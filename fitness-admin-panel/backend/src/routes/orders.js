const express = require('express');
const pool = require('../config/database');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

// Get all orders
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, userId, startDate, endDate } = req.query;
    const offset = (page - 1) * limit;

    let query = `SELECT o.*, u.first_name, u.last_name, u.email
      FROM orders o LEFT JOIN users u ON o.user_id = u.id WHERE 1=1`;
    const params = [];
    let paramCount = 0;

    if (status) {
      params.push(status);
      query += ` AND o.status = $${++paramCount}`;
    }
    if (userId) {
      params.push(userId);
      query += ` AND o.user_id = $${++paramCount}`;
    }
    if (startDate) {
      params.push(startDate);
      query += ` AND o.created_at >= $${++paramCount}`;
    }
    if (endDate) {
      params.push(endDate);
      query += ` AND o.created_at <= $${++paramCount}`;
    }

    const countResult = await pool.query(query.replace('SELECT o.*, u.first_name, u.last_name, u.email', 'SELECT COUNT(*)'), params);
    const total = parseInt(countResult.rows[0].count);

    params.push(limit, offset);
    query += ` ORDER BY o.created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;

    const result = await pool.query(query, params);

    res.json({
      orders: result.rows,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single order with items
router.get('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const orderResult = await pool.query(
      `SELECT o.*, u.first_name, u.last_name, u.email
       FROM orders o LEFT JOIN users u ON o.user_id = u.id WHERE o.id = $1`,
      [req.params.id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const itemsResult = await pool.query(
      `SELECT oi.*, p.name as product_name, p.sku
       FROM order_items oi JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = $1`,
      [req.params.id]
    );

    res.json({
      ...orderResult.rows[0],
      items: itemsResult.rows
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create order
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { userId, items, shippingAddress, billingAddress, paymentMethod, notes } = req.body;
    const orderNumber = `ORD-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;

    let subtotal = 0;
    for (const item of items) {
      const productResult = await client.query('SELECT price FROM products WHERE id = $1', [item.productId]);
      if (productResult.rows.length === 0) throw new Error(`Product ${item.productId} not found`);
      subtotal += productResult.rows[0].price * item.quantity;
    }

    const tax = subtotal * 0.1;
    const shipping = 10;
    const total = subtotal + tax + shipping;

    const orderResult = await client.query(
      `INSERT INTO orders (user_id, order_number, subtotal, tax, shipping, total, shipping_address, billing_address, payment_method, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
      [userId, orderNumber, subtotal, tax, shipping, total, shippingAddress, billingAddress, paymentMethod, notes]
    );

    const orderId = orderResult.rows[0].id;

    for (const item of items) {
      const productResult = await client.query('SELECT price FROM products WHERE id = $1', [item.productId]);
      const price = productResult.rows[0].price;
      const itemTotal = price * item.quantity;

      await client.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price, total) VALUES ($1, $2, $3, $4, $5)',
        [orderId, item.productId, item.quantity, price, itemTotal]
      );

      await client.query('UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2', [item.quantity, item.productId]);
    }

    await client.query('COMMIT');
    res.status(201).json({ id: orderId, orderNumber, message: 'Order created successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// Update order status
router.patch('/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status, paymentStatus } = req.body;

    await pool.query(
      `UPDATE orders SET
        status = COALESCE($1, status),
        payment_status = COALESCE($2, payment_status),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [status, paymentStatus, req.params.id]
    );

    res.json({ message: 'Order status updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
