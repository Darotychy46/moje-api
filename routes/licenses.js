const express = require('express');
const router = express.Router();
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const { db } = require('../server');

// Get user license info
router.get('/my-license', verifyToken, async (req, res) => {
  try {
    const userDoc = await db.collection('users').doc(req.userId).get();
    const userData = userDoc.data();

    res.json({
      licenseType: userData.licenseType,
      productLimit: userData.productLimit,
      productsUsed: userData.productsCount,
      productsRemaining: userData.productLimit - userData.productsCount,
      isActive: userData.isActive,
      createdAt: userData.createdAt.toDate(),
      lastLogin: userData.lastLogin?.toDate() || null
    });
  } catch (error) {
    console.error('Get license error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Admin: Upgrade/Downgrade license
router.put('/admin/upgrade/:userId', verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { licenseType } = req.body;

    const licenseMap = {
      'demo': 5,
      'light': 20,
      'pro': 999
    };

    if (!licenseMap[licenseType]) {
      return res.status(400).json({ error: 'Invalid license type' });
    }

    const userRef = db.collection('users').doc(userId);
    await userRef.update({
      licenseType,
      productLimit: licenseMap[licenseType],
      updatedAt: new Date()
    });

    res.json({ message: `License upgraded to ${licenseType}`, productLimit: licenseMap[licenseType] });
  } catch (error) {
    console.error('Upgrade license error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;