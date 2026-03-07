const express = require('express');
const router = express.Router();
const axios = require('axios');
const nodemailer = require('nodemailer');
const { verifyToken } = require('../middleware/auth');
const { db } = require('../server');

// Email transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Get product price from Allegro
const fetchAllegroPrice = async (allegroUrl) => {
  try {
    // This would be replaced with actual Allegro API call
    // For now, returning mock data
    const response = await axios.get(allegroUrl);
    // Parse price from HTML or use Allegro API
    return { price: 99.99, lastUpdated: new Date() };
  } catch (error) {
    console.error('Fetch price error:', error);
    return null;
  }
};

// Check price and send notification
router.post('/check-and-notify', async (req, res) => {
  try {
    const productsSnapshot = await db.collection('products')
      .where('isMonitoring', '==', true)
      .get();

    let notificationsSent = 0;

    for (const doc of productsSnapshot.docs) {
      const product = doc.data();
      const currentPrice = await fetchAllegroPrice(product.allegro_url);

      if (!currentPrice) continue;

      // Save price to history
      await doc.ref.update({
        currentPrice: currentPrice.price,
        lastChecked: new Date(),
        priceHistory: [...(product.priceHistory || []), {
          price: currentPrice.price,
          date: new Date()
        }]
      });

      // Check if price triggers alert
      let shouldNotify = false;
      let notificationType = '';

      if (currentPrice.price < product.priceFloor) {
        shouldNotify = true;
        notificationType = 'PRICE_DROP';
      } else if (currentPrice.price > product.priceCeiling) {
        shouldNotify = true;
        notificationType = 'PRICE_RISE';
      }

      if (shouldNotify) {
        // Get user email
        const userDoc = await db.collection('users').doc(product.userId).get();
        const userEmail = userDoc.data().email;

        // Send email
        const emailSubject = notificationType === 'PRICE_DROP'
          ? `⬇️ Cena spadła! ${product.productName} - ${currentPrice.price} zł`
          : `⬆️ Cena wzrosła! ${product.productName} - ${currentPrice.price} zł`;

        const emailBody = `
          <h2>${emailSubject}</h2>
          <p><strong>Produkt:</strong> ${product.productName}</p>
          <p><strong>Aktualna cena:</strong> ${currentPrice.price} zł</p>
          <p><strong>Dolny próg:</strong> ${product.priceFloor} zł</p>
          <p><strong>Górny próg:</strong> ${product.priceCeiling} zł</p>
          <p><a href="${product.allegro_url}">Przejdź do produktu</a></p>
        `;

        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: userEmail,
          subject: emailSubject,
          html: emailBody
        });

        notificationsSent++;
      }
    }

    res.json({
      message: 'Price check completed',
      notificationsSent,
      timestamp: new Date()
    });
  } catch (error) {
    console.error('Check price error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get price history
router.get('/history/:productId', verifyToken, async (req, res) => {
  try {
    const { productId } = req.params;
    const productDoc = await db.collection('products').doc(productId).get();

    if (!productDoc.exists || productDoc.data().userId !== req.userId) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const priceHistory = productDoc.data().priceHistory || [];

    res.json({
      productName: productDoc.data().productName,
      priceHistory: priceHistory.sort((a, b) => new Date(a.date) - new Date(b.date))
    });
  } catch (error) {
    console.error('Get price history error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;