const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../server');

// Register
router.post('/register', async (req, res) => {
  try {
    const { email, password, licenseType } = req.body;

    if (!email || !password || !licenseType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const userSnapshot = await db.collection('users').where('email', '==', email).get();
    if (!userSnapshot.empty) {
      return res.status(409).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const userData = {
      email,
      password: hashedPassword,
      licenseType,
      createdAt: new Date(),
      isActive: true,
      productLimit: licenseType === 'demo' ? 5 : licenseType === 'light' ? 20 : 999,
      productsCount: 0,
      lastLogin: null,
      role: 'user'
    };

    const userRef = await db.collection('users').add(userData);

    const token = jwt.sign(
      { userId: userRef.id, email, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      userId: userRef.id,
      email,
      licenseType,
      token
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const userSnapshot = await db.collection('users').where('email', '==', email).get();
    if (userSnapshot.empty) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = userSnapshot.docs[0];
    const userData = user.data();

    const passwordMatch = await bcrypt.compare(password, userData.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    await user.ref.update({ lastLogin: new Date() });

    const token = jwt.sign(
      { userId: user.id, email: userData.email, role: userData.role || 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      userId: user.id,
      email: userData.email,
      licenseType: userData.licenseType,
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;