const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all users with pagination and filters
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, role, status, search } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT id, email, first_name, last_name, phone, role, membership_status, membership_type, created_at, last_login FROM users WHERE 1=1';
    const params = [];
    let paramCount = 0;

    if (role) {
      params.push(role);
      query += ` AND role = $${++paramCount}`;
    }
    if (status) {
      params.push(status);
      query += ` AND membership_status = $${++paramCount}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (email ILIKE $${++paramCount} OR first_name ILIKE $${paramCount} OR last_name ILIKE $${paramCount})`;
    }

    const countResult = await pool.query(query.replace('SELECT id, email, first_name, last_name, phone, role, membership_status, membership_type, created_at, last_login', 'SELECT COUNT(*)'), params);
    const total = parseInt(countResult.rows[0].count);

    params.push(limit, offset);
    query += ` ORDER BY created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;

    const result = await pool.query(query, params);

    res.json({
      users: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single user
router.get('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, first_name, last_name, phone, avatar_url, role, membership_status, membership_type, membership_start, membership_end, fitness_goals, created_at, last_login, gdpr_consent, gdpr_consent_date FROM users WHERE id = $1',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user progress
    const progressResult = await pool.query(
      'SELECT * FROM user_progress WHERE user_id = $1 ORDER BY recorded_at DESC LIMIT 10',
      [req.params.id]
    );

    res.json({
      ...result.rows[0],
      progress: progressResult.rows
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create user
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, role, membershipStatus, membershipType } = req.body;

    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (email, password, first_name, last_name, phone, role, membership_status, membership_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [email, hashedPassword, firstName, lastName, phone, role || 'member', membershipStatus || 'active', membershipType]
    );

    res.status(201).json({ id: result.rows[0].id, message: 'User created successfully' });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { firstName, lastName, phone, role, membershipStatus, membershipType, membershipStart, membershipEnd, fitnessGoals } = req.body;

    await pool.query(
      `UPDATE users SET
        first_name = COALESCE($1, first_name),
        last_name = COALESCE($2, last_name),
        phone = COALESCE($3, phone),
        role = COALESCE($4, role),
        membership_status = COALESCE($5, membership_status),
        membership_type = COALESCE($6, membership_type),
        membership_start = COALESCE($7, membership_start),
        membership_end = COALESCE($8, membership_end),
        fitness_goals = COALESCE($9, fitness_goals),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $10`,
      [firstName, lastName, phone, role, membershipStatus, membershipType, membershipStart, membershipEnd, fitnessGoals, req.params.id]
    );

    res.json({ message: 'User updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete user
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add user progress
router.post('/:id/progress', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { weight, height, bodyFatPercentage } = req.body;

    await pool.query(
      'INSERT INTO user_progress (user_id, weight, height, body_fat_percentage) VALUES ($1, $2, $3, $4)',
      [req.params.id, weight, height, bodyFatPercentage]
    );

    res.status(201).json({ message: 'Progress recorded successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
