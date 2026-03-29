const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');

const router = express.Router();

// Total spent by student
router.get('/total-spent/:studentId', async (req, res) => {
  try {
    const { studentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }

    const result = await Order.aggregate([
      { $match: { student: new mongoose.Types.ObjectId(studentId) } },
      { $group: { _id: '$student', totalSpent: { $sum: '$totalPrice' } } }
    ]);

    res.json({
      studentId,
      totalSpent: result[0]?.totalSpent || 0
    });
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// Top menu items
router.get('/top-menu-items', async (req, res) => {
  try {
    let { limit = 5 } = req.query;
    limit = parseInt(limit);

    const result = await Order.aggregate([
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.menuItem',
          totalQuantity: { $sum: '$items.quantity' }
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: limit }
    ]);

    const populated = await MenuItem.populate(result, {
      path: '_id'
    });

    res.json(
      populated.map(r => ({
        menuItem: r._id,
        totalQuantity: r.totalQuantity
      }))
    );
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

// Daily orders
router.get('/daily-orders', async (req, res) => {
  try {
    const result = await Order.aggregate([
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json(
      result.map(r => ({
        date: r._id,
        orderCount: r.orderCount
      }))
    );
  } catch {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;