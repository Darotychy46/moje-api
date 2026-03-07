const express = require('express');
const router = express.Router();
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const { db } = require('../server');

// Get all users
router.get('/users', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const usersSnapshot = await db.collection('users').get();
    const users = [];

    usersSnapshot.forEach(doc => {
      const userData = doc.data();
      users.push({
        id: doc.id,
        email: userData.email,
        licenseType: userData.licenseType,
        productsCount: userData.productsCount,
        productLimit: userData.productLimit,
        isActive: userData.isActive,
        createdAt: userData.createdAt.toDate(),
        lastLogin: userData.lastLogin?.toDate() || null,
        role: userData.role || 'user'
      });
    });

    res.json({
      totalUsers: users.length,
      users
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Block/Unblock user
router.put('/users/:userId/toggle-status', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const currentStatus = userDoc.data().isActive;
    await userRef.update({ isActive: !currentStatus });

    res.json({
      message: `User ${!currentStatus ? 'blocked' : 'activated'}`,
      isActive: !currentStatus
    });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get platform statistics
router.get('/stats', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const usersSnapshot = await db.collection('users').get();
    const productsSnapshot = await db.collection('products').get();

    let totalProducts = 0;
    let totalNotifications = 0;

    usersSnapshot.forEach(doc => {
      totalProducts += doc.data().productsCount || 0;
    });

    res.json({
      totalUsers: usersSnapshot.size,
      totalProducts,
      demoUsers: usersSnapshot.docs.filter(d => d.data().licenseType === 'demo').length,
      lightUsers: usersSnapshot.docs.filter(d => d.data().licenseType === 'light').length,
      proUsers: usersSnapshot.docs.filter(d => d.data().licenseType === 'pro').length,
      activeUsers: usersSnapshot.docs.filter(d => d.data().isActive).length,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;