const express = require('express');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all membership plans
router.get('/plans', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM membership_plans ORDER BY price');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create membership plan
router.post('/plans', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, description, price, durationMonths, features, isActive, stripePriceId } = req.body;

    const result = await pool.query(
      `INSERT INTO membership_plans (name, description, price, duration_months, features, is_active, stripe_price_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [name, description, price, durationMonths, features, isActive !== false, stripePriceId]
    );

    res.status(201).json({ id: result.rows[0].id, message: 'Membership plan created successfully' });
  } catch (error) {
    console.error('Create plan error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update membership plan
router.put('/plans/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, description, price, durationMonths, features, isActive, stripePriceId } = req.body;

    await pool.query(
      `UPDATE membership_plans SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        price = COALESCE($3, price),
        duration_months = COALESCE($4, duration_months),
        features = COALESCE($5, features),
        is_active = COALESCE($6, is_active),
        stripe_price_id = COALESCE($7, stripe_price_id)
       WHERE id = $8`,
      [name, description, price, durationMonths, features, isActive, stripePriceId, req.params.id]
    );

    res.json({ message: 'Membership plan updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete membership plan
router.delete('/plans/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM membership_plans WHERE id = $1', [req.params.id]);
    res.json({ message: 'Membership plan deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all subscriptions
router.get('/subscriptions', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status, userId } = req.query;

    let query = `SELECT s.*, u.first_name, u.last_name, u.email, mp.name as plan_name, mp.price
      FROM subscriptions s
      JOIN users u ON s.user_id = u.id
      JOIN membership_plans mp ON s.plan_id = mp.id WHERE 1=1`;
    const params = [];
    let paramCount = 0;

    if (status) {
      params.push(status);
      query += ` AND s.status = $${++paramCount}`;
    }
    if (userId) {
      params.push(userId);
      query += ` AND s.user_id = $${++paramCount}`;
    }

    query += ' ORDER BY s.created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create subscription
router.post('/subscriptions', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userId, planId, startDate, endDate, autoRenew, stripeSubscriptionId } = req.body;

    const result = await pool.query(
      `INSERT INTO subscriptions (user_id, plan_id, start_date, end_date, auto_renew, stripe_subscription_id)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [userId, planId, startDate, endDate, autoRenew !== false, stripeSubscriptionId]
    );

    // Update user membership
    await pool.query(
      `UPDATE users SET membership_status = 'active', membership_start = $1, membership_end = $2 WHERE id = $3`,
      [startDate, endDate, userId]
    );

    res.status(201).json({ id: result.rows[0].id, message: 'Subscription created successfully' });
  } catch (error) {
    console.error('Create subscription error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update subscription status
router.patch('/subscriptions/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status, endDate, autoRenew } = req.body;

    await pool.query(
      `UPDATE subscriptions SET
        status = COALESCE($1, status),
        end_date = COALESCE($2, end_date),
        auto_renew = COALESCE($3, auto_renew)
       WHERE id = $4`,
      [status, endDate, autoRenew, req.params.id]
    );

    res.json({ message: 'Subscription updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
