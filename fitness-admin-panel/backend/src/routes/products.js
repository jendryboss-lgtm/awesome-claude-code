const express = require('express');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all products
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, category, active, search } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM products WHERE 1=1';
    const params = [];
    let paramCount = 0;

    if (category) {
      params.push(category);
      query += ` AND category = $${++paramCount}`;
    }
    if (active !== undefined) {
      params.push(active === 'true');
      query += ` AND is_active = $${++paramCount}`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (name ILIKE $${++paramCount} OR sku ILIKE $${paramCount})`;
    }

    params.push(limit, offset);
    query += ` ORDER BY created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single product
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create product
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, description, price, salePrice, sku, category, stockQuantity, images, isActive } = req.body;

    const result = await pool.query(
      `INSERT INTO products (name, description, price, sale_price, sku, category, stock_quantity, images, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [name, description, price, salePrice, sku, category, stockQuantity || 0, images, isActive !== false]
    );

    res.status(201).json({ id: result.rows[0].id, message: 'Product created successfully' });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update product
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { name, description, price, salePrice, sku, category, stockQuantity, images, isActive } = req.body;

    await pool.query(
      `UPDATE products SET
        name = COALESCE($1, name),
        description = COALESCE($2, description),
        price = COALESCE($3, price),
        sale_price = $4,
        sku = COALESCE($5, sku),
        category = COALESCE($6, category),
        stock_quantity = COALESCE($7, stock_quantity),
        images = COALESCE($8, images),
        is_active = COALESCE($9, is_active),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $10`,
      [name, description, price, salePrice, sku, category, stockQuantity, images, isActive, req.params.id]
    );

    res.json({ message: 'Product updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete product
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    await pool.query('DELETE FROM products WHERE id = $1', [req.params.id]);
    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update stock
router.patch('/:id/stock', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { quantity, operation } = req.body;

    if (operation === 'add') {
      await pool.query('UPDATE products SET stock_quantity = stock_quantity + $1 WHERE id = $2', [quantity, req.params.id]);
    } else if (operation === 'subtract') {
      await pool.query('UPDATE products SET stock_quantity = GREATEST(0, stock_quantity - $1) WHERE id = $2', [quantity, req.params.id]);
    } else {
      await pool.query('UPDATE products SET stock_quantity = $1 WHERE id = $2', [quantity, req.params.id]);
    }

    res.json({ message: 'Stock updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
