const express = require('express');
const MenuItem = require('../models/MenuItem');

const router = express.Router();

// Create menu item
router.post('/', async (req, res) => {
  try {
    const item = new MenuItem(req.body);
    const saved = await item.save();
    res.status(201).json(saved);
  } catch (err) {
    console.error(err.message);
    res.status(400).json({ error: err.message });
  }
});

// Get all menu items
router.get('/', async (req, res) => {
  try {
    const items = await MenuItem.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Search menu items
router.get('/search', async (req, res) => {
  try {
    const { name, category } = req.query;

    let filter = {};

    if (name) {
      filter.name = { $regex: name, $options: 'i' }; // case-insensitive
    }

    if (category) {
      filter.category = category;
    }

    const items = await MenuItem.find(filter).sort({ name: 1 });

    res.json(items);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;