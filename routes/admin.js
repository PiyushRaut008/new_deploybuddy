const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const User = require('../models/User');
const protect = require('../middleware/auth');
const adminOnly = require('../middleware/admin');

// @route   POST /api/admin/create
// @desc    One-time admin account creation (protected by setup key)
// @access  Public (requires ADMIN_SETUP_KEY)
router.post('/create', async (req, res) => {
  try {
    const { name, email, password, setupKey } = req.body;

    if (setupKey !== process.env.ADMIN_SETUP_KEY) {
      return res.status(403).json({ message: 'Invalid setup key' });
    }

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please fill all fields' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already in use' });
    }

    const admin = await User.create({
      name,
      email,
      password,
      role: 'admin'
    });

    res.status(201).json({
      message: 'Admin account created successfully',
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role
    });
  } catch (error) {
    console.error('Admin create error:', error);
    res.status(500).json({ message: 'Failed to create admin account' });
  }
});

// @route   GET /api/admin/stats
// @desc    Get dashboard statistics
// @access  Admin
router.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const pending = await Order.countDocuments({ status: 'Pending' });
    const confirmed = await Order.countDocuments({ status: 'Confirmed' });
    const processing = await Order.countDocuments({ status: 'Processing' });
    const delivered = await Order.countDocuments({ status: 'Delivered' });
    const completed = await Order.countDocuments({ status: 'Completed' });
    const cancelled = await Order.countDocuments({ status: 'Cancelled' });
    const totalUsers = await User.countDocuments({ role: 'user' });

    res.json({
      totalOrders,
      pending,
      confirmed,
      processing,
      delivered,
      completed,
      cancelled,
      totalUsers
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ message: 'Failed to fetch stats' });
  }
});

// @route   GET /api/admin/orders
// @desc    Get all orders (with optional status filter)
// @access  Admin
router.get('/orders', protect, adminOnly, async (req, res) => {
  try {
    const { status, search } = req.query;
    let filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      filter.$or = [
        { customerName: searchRegex },
        { customerEmail: searchRegex },
        { projectName: searchRegex },
        { projectId: searchRegex }
      ];
    }

    const orders = await Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.error('Admin get orders error:', error);
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
});

// @route   PUT /api/admin/orders/:id/status
// @desc    Update order status and/or admin note
// @access  Admin
router.put('/orders/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (status) {
      const validStatuses = ['Pending', 'Confirmed', 'Processing', 'Delivered', 'Completed', 'Cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
      }
      order.status = status;
    }

    if (adminNote !== undefined) {
      order.adminNote = adminNote;
    }

    await order.save();
    res.json(order);
  } catch (error) {
    console.error('Update order error:', error);
    res.status(500).json({ message: 'Failed to update order' });
  }
});

module.exports = router;
