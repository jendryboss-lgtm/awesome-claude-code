const express = require('express');
const pool = require('../config/database');
const { authMiddleware, trainerMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all workout programs
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, difficulty, category, published } = req.query;
    const offset = (page - 1) * limit;

    let query = `SELECT wp.*, u.first_name as creator_first_name, u.last_name as creator_last_name,
      (SELECT COUNT(*) FROM exercises WHERE program_id = wp.id) as exercise_count
      FROM workout_programs wp
      LEFT JOIN users u ON wp.created_by = u.id WHERE 1=1`;
    const params = [];
    let paramCount = 0;

    if (difficulty) {
      params.push(difficulty);
      query += ` AND difficulty = $${++paramCount}`;
    }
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

// Get single workout program with exercises
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const programResult = await pool.query(
      `SELECT wp.*, u.first_name as creator_first_name, u.last_name as creator_last_name
       FROM workout_programs wp
       LEFT JOIN users u ON wp.created_by = u.id
       WHERE wp.id = $1`,
      [req.params.id]
    );

    if (programResult.rows.length === 0) {
      return res.status(404).json({ error: 'Program not found' });
    }

    const exercisesResult = await pool.query(
      'SELECT * FROM exercises WHERE program_id = $1 ORDER BY order_index',
      [req.params.id]
    );

    res.json({
      ...programResult.rows[0],
      exercises: exercisesResult.rows
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create workout program
router.post('/', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    const { title, description, difficulty, durationWeeks, category, imageUrl, videoUrl, isPublished, exercises } = req.body;

    const result = await pool.query(
      `INSERT INTO workout_programs (title, description, difficulty, duration_weeks, category, image_url, video_url, created_by, is_published)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [title, description, difficulty, durationWeeks, category, imageUrl, videoUrl, req.user.id, isPublished || false]
    );

    const programId = result.rows[0].id;

    // Add exercises if provided
    if (exercises && exercises.length > 0) {
      for (let i = 0; i < exercises.length; i++) {
        const ex = exercises[i];
        await pool.query(
          `INSERT INTO exercises (program_id, name, description, sets, reps, duration_seconds, rest_seconds, video_url, image_url, order_index, muscle_groups)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [programId, ex.name, ex.description, ex.sets, ex.reps, ex.durationSeconds, ex.restSeconds, ex.videoUrl, ex.imageUrl, i, ex.muscleGroups]
        );
      }
    }

    res.status(201).json({ id: programId, message: 'Workout program created successfully' });
  } catch (error) {
    console.error('Create workout error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update workout program
router.put('/:id', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    const { title, description, difficulty, durationWeeks, category, imageUrl, videoUrl, isPublished } = req.body;

    await pool.query(
      `UPDATE workout_programs SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        difficulty = COALESCE($3, difficulty),
        duration_weeks = COALESCE($4, duration_weeks),
        category = COALESCE($5, category),
        image_url = COALESCE($6, image_url),
        video_url = COALESCE($7, video_url),
        is_published = COALESCE($8, is_published),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $9`,
      [title, description, difficulty, durationWeeks, category, imageUrl, videoUrl, isPublished, req.params.id]
    );

    res.json({ message: 'Workout program updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete workout program
router.delete('/:id', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM workout_programs WHERE id = $1', [req.params.id]);
    res.json({ message: 'Workout program deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add exercise to program
router.post('/:id/exercises', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    const { name, description, sets, reps, durationSeconds, restSeconds, videoUrl, imageUrl, muscleGroups } = req.body;

    const orderResult = await pool.query(
      'SELECT COALESCE(MAX(order_index), -1) + 1 as next_order FROM exercises WHERE program_id = $1',
      [req.params.id]
    );

    await pool.query(
      `INSERT INTO exercises (program_id, name, description, sets, reps, duration_seconds, rest_seconds, video_url, image_url, order_index, muscle_groups)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [req.params.id, name, description, sets, reps, durationSeconds, restSeconds, videoUrl, imageUrl, orderResult.rows[0].next_order, muscleGroups]
    );

    res.status(201).json({ message: 'Exercise added successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
