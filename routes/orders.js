const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const protect = require('../middleware/auth');

// @route   POST /api/orders
// @desc    Create a new order
// @access  Private (logged-in users)
router.post('/', protect, async (req, res) => {
  try {
    const { projectId, projectName, customerName, customerEmail, customerPhone, description } = req.body;

    if (!projectId || !projectName || !customerName || !customerEmail || !customerPhone) {
      return res.status(400).json({ message: 'Please fill all required fields' });
    }

    const order = await Order.create({
      user: req.user._id,
      projectId,
      projectName,
      customerName,
      customerEmail,
      customerPhone,
      description: description || '',
      status: 'Pending'
    });

    res.status(201).json(order);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ message: 'Failed to create order. Please try again.' });
  }
});

// @route   GET /api/orders/my
// @desc    Get all orders for the logged-in user
// @access  Private
router.get('/my', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
});

// @route   GET /api/orders/my/:id
// @desc    Get a single order by ID (only if it belongs to the user)
// @access  Private
router.get('/my/:id', protect, async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json(order);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ message: 'Failed to fetch order' });
  }
});

module.exports = router;
