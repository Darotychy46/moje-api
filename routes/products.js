const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { db } = require('../server');

// Add product
router.post('/add', verifyToken, async (req, res) => {
  try {
    const { productId, productName, allegro_url, priceFloor, priceCeiling, checkInterval } = req.body;

    // Get user data
    const userRef = db.collection('users').doc(req.userId);
    const userDoc = await userRef.get();
    const userData = userDoc.data();

    // Check product limit
    if (userData.productsCount >= userData.productLimit) {
      return res.status(403).json({
        error: `Product limit reached (${userData.productLimit})`,
        limit: userData.productLimit,
        current: userData.productsCount
      });
    }

    // Add product
    const productData = {
      productId,
      productName,
      allegro_url,
      priceFloor,
      priceCeiling,
      checkInterval: checkInterval || 5, // minutes
      userId: req.userId,
      createdAt: new Date(),
      isMonitoring: true,
      lastChecked: null,
      currentPrice: null,
      priceHistory: []
    };

    const productRef = await db.collection('products').add(productData);

    // Update product count
    await userRef.update({ productsCount: userData.productsCount + 1 });

    res.status(201).json({
      message: 'Product added successfully',
      productId: productRef.id,
      product: productData
    });
  } catch (error) {
    console.error('Add product error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get user products
router.get('/my-products', verifyToken, async (req, res) => {
  try {
    const productsSnapshot = await db.collection('products')
      .where('userId', '==', req.userId)
      .get();

    const products = [];
    productsSnapshot.forEach(doc => {
      products.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      count: products.length,
      products
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Delete product
router.delete('/:productId', verifyToken, async (req, res) => {
  try {
    const { productId } = req.params;

    const productRef = db.collection('products').doc(productId);
    const productDoc = await productRef.get();

    if (!productDoc.exists || productDoc.data().userId !== req.userId) {
      return res.status(404).json({ error: 'Product not found' });
    }

    await productRef.delete();

    // Update product count
    const userRef = db.collection('users').doc(req.userId);
    const userDoc = await userRef.get();
    const userData = userDoc.data();
    await userRef.update({ productsCount: Math.max(0, userData.productsCount - 1) });

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;