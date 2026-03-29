const express = require('express');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');

const router = express.Router();

// Calculate total price
async function calculateTotalPrice(items) {
  const ids = items.map(i => i.menuItem);

  const menuItems = await MenuItem.find({
    _id: { $in: ids }
  });

  const priceMap = {};
  menuItems.forEach(m => {
    priceMap[m._id] = m.price;
  });

  let total = 0;

  for (let item of items) {
    if (!priceMap[item.menuItem]) {
      throw new Error('Invalid menu item ID');
    }
    total += priceMap[item.menuItem] * item.quantity;
  }

  return total;
}

// Place order
router.post('/', async (req, res) => {
  try {
    const { student, items } = req.body;

    if (!student || !items || items.length === 0) {
      return res.status(400).json({ error: 'Invalid input' });
    }

    const totalPrice = await calculateTotalPrice(items);

    const order = new Order({
      student,
      items,
      totalPrice
    });

    const saved = await order.save();

    const populated = await Order.findById(saved._id)
      .populate('student')
      .populate('items.menuItem');

    res.status(201).json(populated);
  } catch (err) {
    console.error(err.message);
    res.status(400).json({ error: err.message });
  }
});

// Get orders (pagination)
router.get('/', async (req, res) => {
  try {
    let { page = 1, limit = 5 } = req.query;

    page = parseInt(page);
    limit = parseInt(limit);

    const skip = (page - 1) * limit;

    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('student')
      .populate('items.menuItem');

    const total = await Order.countDocuments();

    res.json({ total, page, limit, orders });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get order by ID
router.get('/:id', async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('student')
      .populate('items.menuItem');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(order);
  } catch {
    res.status(400).json({ error: 'Invalid ID' });
  }
});

// Update order status
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;

    const allowed = ['PLACED', 'PREPARING', 'DELIVERED', 'CANCELLED'];

    if (!allowed.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const updated = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    )
      .populate('student')
      .populate('items.menuItem');

    if (!updated) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete order
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Order.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({ message: 'Order deleted successfully' });
  } catch {
    res.status(400).json({ error: 'Invalid ID' });
  }
});

module.exports = router;