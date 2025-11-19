const express = require('express');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get dashboard stats
router.get('/dashboard', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const stats = {};

    // Total users by role
    const usersResult = await pool.query(`
      SELECT role, COUNT(*) as count FROM users GROUP BY role
    `);
    stats.usersByRole = usersResult.rows;

    // Total active members
    const activeMembersResult = await pool.query(`
      SELECT COUNT(*) as count FROM users WHERE membership_status = 'active'
    `);
    stats.activeMembers = parseInt(activeMembersResult.rows[0].count);

    // New members this month
    const newMembersResult = await pool.query(`
      SELECT COUNT(*) as count FROM users
      WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE)
    `);
    stats.newMembersThisMonth = parseInt(newMembersResult.rows[0].count);

    // Revenue this month
    const revenueResult = await pool.query(`
      SELECT COALESCE(SUM(total), 0) as total FROM orders
      WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE) AND payment_status = 'completed'
    `);
    stats.revenueThisMonth = parseFloat(revenueResult.rows[0].total);

    // Total orders
    const ordersResult = await pool.query(`SELECT COUNT(*) as count FROM orders`);
    stats.totalOrders = parseInt(ordersResult.rows[0].count);

    // Popular workouts
    const workoutsResult = await pool.query(`
      SELECT title, category,
        (SELECT COUNT(*) FROM analytics_events WHERE event_type = 'workout_started' AND event_data->>'workout_id' = wp.id::text) as views
      FROM workout_programs wp WHERE is_published = true
      ORDER BY views DESC LIMIT 5
    `);
    stats.popularWorkouts = workoutsResult.rows;

    // Upcoming classes
    const classesResult = await pool.query(`
      SELECT fc.name, cs.scheduled_date, cs.start_time,
        (SELECT COUNT(*) FROM class_bookings WHERE schedule_id = cs.id) as bookings
      FROM class_schedules cs
      JOIN fitness_classes fc ON cs.class_id = fc.id
      WHERE cs.scheduled_date >= CURRENT_DATE AND cs.status = 'scheduled'
      ORDER BY cs.scheduled_date, cs.start_time LIMIT 5
    `);
    stats.upcomingClasses = classesResult.rows;

    res.json(stats);
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Revenue analytics
router.get('/revenue', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { period = 'month' } = req.query;

    let dateFormat, groupBy;
    if (period === 'day') {
      dateFormat = 'YYYY-MM-DD';
      groupBy = "DATE_TRUNC('day', created_at)";
    } else if (period === 'week') {
      dateFormat = 'IYYY-IW';
      groupBy = "DATE_TRUNC('week', created_at)";
    } else {
      dateFormat = 'YYYY-MM';
      groupBy = "DATE_TRUNC('month', created_at)";
    }

    const result = await pool.query(`
      SELECT TO_CHAR(${groupBy}, '${dateFormat}') as period,
        COUNT(*) as orders,
        SUM(total) as revenue
      FROM orders
      WHERE payment_status = 'completed' AND created_at >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY ${groupBy}
      ORDER BY ${groupBy}
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// User engagement
router.get('/engagement', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT event_type, COUNT(*) as count,
        DATE_TRUNC('day', created_at) as date
      FROM analytics_events
      WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY event_type, DATE_TRUNC('day', created_at)
      ORDER BY date
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Member retention
router.get('/retention', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        DATE_TRUNC('month', created_at) as cohort_month,
        COUNT(*) as total_members,
        COUNT(*) FILTER (WHERE membership_status = 'active') as retained_members
      FROM users
      WHERE role = 'member'
      GROUP BY DATE_TRUNC('month', created_at)
      ORDER BY cohort_month DESC
      LIMIT 12
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Class attendance
router.get('/class-attendance', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT fc.name, fc.class_type,
        COUNT(cb.id) as total_bookings,
        COUNT(cb.id) FILTER (WHERE cb.status = 'attended') as attended,
        COUNT(cb.id) FILTER (WHERE cb.status = 'no_show') as no_shows
      FROM fitness_classes fc
      LEFT JOIN class_schedules cs ON cs.class_id = fc.id
      LEFT JOIN class_bookings cb ON cb.schedule_id = cs.id
      WHERE cs.scheduled_date >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY fc.id, fc.name, fc.class_type
      ORDER BY total_bookings DESC
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Track analytics event
router.post('/event', authMiddleware, async (req, res) => {
  try {
    const { eventType, eventData } = req.body;

    await pool.query(
      'INSERT INTO analytics_events (user_id, event_type, event_data) VALUES ($1, $2, $3)',
      [req.user.id, eventType, eventData]
    );

    res.status(201).json({ message: 'Event tracked' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
