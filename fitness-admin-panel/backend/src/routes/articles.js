const express = require('express');
const pool = require('../config/database');
const { authMiddleware, trainerMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all articles
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, category, published } = req.query;
    const offset = (page - 1) * limit;

    let query = `SELECT a.*, u.first_name as author_first_name, u.last_name as author_last_name
      FROM articles a LEFT JOIN users u ON a.author_id = u.id WHERE 1=1`;
    const params = [];
    let paramCount = 0;

    if (category) {
      params.push(category);
      query += ` AND category = $${++paramCount}`;
    }
    if (published !== undefined) {
      params.push(published === 'true');
      query += ` AND is_published = $${++paramCount}`;
    }

    params.push(limit, offset);
    query += ` ORDER BY created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single article
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT a.*, u.first_name as author_first_name, u.last_name as author_last_name
       FROM articles a LEFT JOIN users u ON a.author_id = u.id WHERE a.id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Article not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create article
router.post('/', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    const { title, content, excerpt, featuredImage, category, tags, isPublished } = req.body;

    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const result = await pool.query(
      `INSERT INTO articles (title, slug, content, excerpt, featured_image, category, tags, author_id, is_published, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [title, slug, content, excerpt, featuredImage, category, tags, req.user.id, isPublished || false, isPublished ? new Date() : null]
    );

    res.status(201).json({ id: result.rows[0].id, message: 'Article created successfully' });
  } catch (error) {
    console.error('Create article error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update article
router.put('/:id', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    const { title, content, excerpt, featuredImage, category, tags, isPublished } = req.body;

    let slug = null;
    if (title) {
      slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }

    await pool.query(
      `UPDATE articles SET
        title = COALESCE($1, title),
        slug = COALESCE($2, slug),
        content = COALESCE($3, content),
        excerpt = COALESCE($4, excerpt),
        featured_image = COALESCE($5, featured_image),
        category = COALESCE($6, category),
        tags = COALESCE($7, tags),
        is_published = COALESCE($8, is_published),
        published_at = CASE WHEN $8 = true AND published_at IS NULL THEN CURRENT_TIMESTAMP ELSE published_at END,
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $9`,
      [title, slug, content, excerpt, featuredImage, category, tags, isPublished, req.params.id]
    );

    res.json({ message: 'Article updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete article
router.delete('/:id', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM articles WHERE id = $1', [req.params.id]);
    res.json({ message: 'Article deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
