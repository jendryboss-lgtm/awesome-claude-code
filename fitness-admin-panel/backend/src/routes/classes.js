const express = require('express');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware, trainerMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all fitness classes
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { classType, instructorId, active } = req.query;

    let query = `SELECT fc.*, u.first_name as instructor_first_name, u.last_name as instructor_last_name
      FROM fitness_classes fc LEFT JOIN users u ON fc.instructor_id = u.id WHERE 1=1`;
    const params = [];
    let paramCount = 0;

    if (classType) {
      params.push(classType);
      query += ` AND class_type = $${++paramCount}`;
    }
    if (instructorId) {
      params.push(instructorId);
      query += ` AND instructor_id = $${++paramCount}`;
    }
    if (active !== undefined) {
      params.push(active === 'true');
      query += ` AND is_active = $${++paramCount}`;
    }

    query += ' ORDER BY name';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get schedules
router.get('/schedules', authMiddleware, async (req, res) => {
  try {
    const { startDate, endDate, classId } = req.query;

    let query = `SELECT cs.*, fc.name as class_name, fc.class_type, fc.duration_minutes,
      u.first_name as instructor_first_name, u.last_name as instructor_last_name,
      (SELECT COUNT(*) FROM class_bookings WHERE schedule_id = cs.id AND status = 'booked') as booked_count
      FROM class_schedules cs
      JOIN fitness_classes fc ON cs.class_id = fc.id
      LEFT JOIN users u ON fc.instructor_id = u.id
      WHERE 1=1`;
    const params = [];
    let paramCount = 0;

    if (startDate) {
      params.push(startDate);
      query += ` AND scheduled_date >= $${++paramCount}`;
    }
    if (endDate) {
      params.push(endDate);
      query += ` AND scheduled_date <= $${++paramCount}`;
    }
    if (classId) {
      params.push(classId);
      query += ` AND class_id = $${++paramCount}`;
    }

    query += ' ORDER BY scheduled_date, start_time';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create fitness class
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, description, classType, instructorId, durationMinutes, maxParticipants, location, isVirtual, virtualLink, imageUrl } = req.body;

    const result = await pool.query(
      `INSERT INTO fitness_classes (name, description, class_type, instructor_id, duration_minutes, max_participants, location, is_virtual, virtual_link, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [name, description, classType, instructorId, durationMinutes, maxParticipants, location, isVirtual || false, virtualLink, imageUrl]
    );

    res.status(201).json({ id: result.rows[0].id, message: 'Fitness class created successfully' });
  } catch (error) {
    console.error('Create class error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update fitness class
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, description, classType, instructorId, durationMinutes, maxParticipants, location, isVirtual, virtualLink, imageUrl, isActive } = req.body;

    await pool.query(
      `UPDATE fitness_classes SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        class_type = COALESCE($3, class_type),
        instructor_id = COALESCE($4, instructor_id),
        duration_minutes = COALESCE($5, duration_minutes),
        max_participants = COALESCE($6, max_participants),
        location = COALESCE($7, location),
        is_virtual = COALESCE($8, is_virtual),
        virtual_link = COALESCE($9, virtual_link),
        image_url = COALESCE($10, image_url),
        is_active = COALESCE($11, is_active)
       WHERE id = $12`,
      [name, description, classType, instructorId, durationMinutes, maxParticipants, location, isVirtual, virtualLink, imageUrl, isActive, req.params.id]
    );

    res.json({ message: 'Fitness class updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete fitness class
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM fitness_classes WHERE id = $1', [req.params.id]);
    res.json({ message: 'Fitness class deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create schedule
router.post('/schedules', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    const { classId, scheduledDate, startTime, endTime, recurring, notes } = req.body;

    const result = await pool.query(
      `INSERT INTO class_schedules (class_id, scheduled_date, start_time, end_time, recurring, notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [classId, scheduledDate, startTime, endTime, recurring, notes]
    );

    res.status(201).json({ id: result.rows[0].id, message: 'Schedule created successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update schedule
router.put('/schedules/:id', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    const { scheduledDate, startTime, endTime, status, notes } = req.body;

    await pool.query(
      `UPDATE class_schedules SET
        scheduled_date = COALESCE($1, scheduled_date),
        start_time = COALESCE($2, start_time),
        end_time = COALESCE($3, end_time),
        status = COALESCE($4, status),
        notes = COALESCE($5, notes)
       WHERE id = $6`,
      [scheduledDate, startTime, endTime, status, notes, req.params.id]
    );

    res.json({ message: 'Schedule updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get bookings for a schedule
router.get('/schedules/:id/bookings', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT cb.*, u.first_name, u.last_name, u.email
       FROM class_bookings cb JOIN users u ON cb.user_id = u.id
       WHERE cb.schedule_id = $1 ORDER BY cb.booked_at`,
      [req.params.id]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get trainers (for instructor assignment)
router.get('/trainers', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, first_name, last_name, email FROM users WHERE role IN ('trainer', 'admin') ORDER BY first_name"
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
