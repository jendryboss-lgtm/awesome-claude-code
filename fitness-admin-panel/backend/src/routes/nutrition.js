const express = require('express');
const pool = require('../config/database');
const { authMiddleware, trainerMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all nutrition plans
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, dietType, published } = req.query;
    const offset = (page - 1) * limit;

    let query = `SELECT np.*, u.first_name as creator_first_name, u.last_name as creator_last_name,
      (SELECT COUNT(*) FROM meals WHERE plan_id = np.id) as meal_count
      FROM nutrition_plans np LEFT JOIN users u ON np.created_by = u.id WHERE 1=1`;
    const params = [];
    let paramCount = 0;

    if (dietType) {
      params.push(dietType);
      query += ` AND diet_type = $${++paramCount}`;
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

// Get single nutrition plan with meals
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const planResult = await pool.query(
      `SELECT np.*, u.first_name as creator_first_name, u.last_name as creator_last_name
       FROM nutrition_plans np LEFT JOIN users u ON np.created_by = u.id WHERE np.id = $1`,
      [req.params.id]
    );

    if (planResult.rows.length === 0) {
      return res.status(404).json({ error: 'Nutrition plan not found' });
    }

    const mealsResult = await pool.query('SELECT * FROM meals WHERE plan_id = $1', [req.params.id]);

    res.json({
      ...planResult.rows[0],
      meals: mealsResult.rows
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create nutrition plan
router.post('/', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    const { title, description, caloriesTarget, proteinGrams, carbsGrams, fatGrams, mealCount, dietType, isPublished, meals } = req.body;

    const result = await pool.query(
      `INSERT INTO nutrition_plans (title, description, calories_target, protein_grams, carbs_grams, fat_grams, meal_count, diet_type, created_by, is_published)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [title, description, caloriesTarget, proteinGrams, carbsGrams, fatGrams, mealCount, dietType, req.user.id, isPublished || false]
    );

    const planId = result.rows[0].id;

    if (meals && meals.length > 0) {
      for (const meal of meals) {
        await pool.query(
          `INSERT INTO meals (plan_id, meal_type, name, ingredients, instructions, calories, protein, carbs, fat, image_url)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [planId, meal.mealType, meal.name, meal.ingredients, meal.instructions, meal.calories, meal.protein, meal.carbs, meal.fat, meal.imageUrl]
        );
      }
    }

    res.status(201).json({ id: planId, message: 'Nutrition plan created successfully' });
  } catch (error) {
    console.error('Create nutrition plan error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update nutrition plan
router.put('/:id', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    const { title, description, caloriesTarget, proteinGrams, carbsGrams, fatGrams, mealCount, dietType, isPublished } = req.body;

    await pool.query(
      `UPDATE nutrition_plans SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        calories_target = COALESCE($3, calories_target),
        protein_grams = COALESCE($4, protein_grams),
        carbs_grams = COALESCE($5, carbs_grams),
        fat_grams = COALESCE($6, fat_grams),
        meal_count = COALESCE($7, meal_count),
        diet_type = COALESCE($8, diet_type),
        is_published = COALESCE($9, is_published),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $10`,
      [title, description, caloriesTarget, proteinGrams, carbsGrams, fatGrams, mealCount, dietType, isPublished, req.params.id]
    );

    res.json({ message: 'Nutrition plan updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete nutrition plan
router.delete('/:id', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM nutrition_plans WHERE id = $1', [req.params.id]);
    res.json({ message: 'Nutrition plan deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add meal to plan
router.post('/:id/meals', authMiddleware, trainerMiddleware, async (req, res) => {
  try {
    const { mealType, name, ingredients, instructions, calories, protein, carbs, fat, imageUrl } = req.body;

    await pool.query(
      `INSERT INTO meals (plan_id, meal_type, name, ingredients, instructions, calories, protein, carbs, fat, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [req.params.id, mealType, name, ingredients, instructions, calories, protein, carbs, fat, imageUrl]
    );

    res.status(201).json({ message: 'Meal added successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
