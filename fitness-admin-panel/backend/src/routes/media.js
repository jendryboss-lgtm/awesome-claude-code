const express = require('express');
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');
const upload = require('../middleware/upload');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Get all media
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 50, type } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM media WHERE 1=1';
    const params = [];
    let paramCount = 0;

    if (type) {
      params.push(type);
      query += ` AND file_type = $${++paramCount}`;
    }

    params.push(limit, offset);
    query += ` ORDER BY created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Upload file
router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { filename, originalname, path: filePath, size, mimetype } = req.file;
    const fileType = mimetype.split('/')[0];

    const result = await pool.query(
      `INSERT INTO media (filename, original_name, file_path, file_type, file_size, mime_type, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [filename, originalname, `/uploads/${filename}`, fileType, size, mimetype, req.user.id]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Upload multiple files
router.post('/upload-multiple', authMiddleware, upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const uploadedFiles = [];

    for (const file of req.files) {
      const { filename, originalname, size, mimetype } = file;
      const fileType = mimetype.split('/')[0];

      const result = await pool.query(
        `INSERT INTO media (filename, original_name, file_path, file_type, file_size, mime_type, uploaded_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [filename, originalname, `/uploads/${filename}`, fileType, size, mimetype, req.user.id]
      );

      uploadedFiles.push(result.rows[0]);
    }

    res.status(201).json(uploadedFiles);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete media
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM media WHERE id = $1', [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Media not found' });
    }

    const media = result.rows[0];
    const filePath = path.join(__dirname, '../../', media.file_path);

    // Delete file from disk
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete from database
    await pool.query('DELETE FROM media WHERE id = $1', [req.params.id]);

    res.json({ message: 'Media deleted successfully' });
  } catch (error) {
    console.error('Delete media error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
