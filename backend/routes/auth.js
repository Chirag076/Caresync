const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Family = require('../models/Family');

// Register Family
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phoneNumber } = req.body;
    
    let family = await Family.findOne({ email });
    if (family) {
      return res.status(400).json({ msg: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    family = new Family({
      name,
      email,
      password: hashedPassword,
      phoneNumber
    });

    await family.save();

    const payload = { family: { id: family.id } };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'secretcode', { expiresIn: '7d' });

    res.json({ token, family: { id: family.id, name, email } });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Login Family
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    let family = await Family.findOne({ email });
    if (!family) {
      return res.status(400).json({ msg: 'Invalid Credentials' });
    }

    const isMatch = await bcrypt.compare(password, family.password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid Credentials' });
    }

    const payload = { family: { id: family.id } };
    const token = jwt.sign(payload, process.env.JWT_SECRET || 'secretcode', { expiresIn: '7d' });

    res.json({ token, family: { id: family.id, name: family.name, email } });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Get Logged In User
router.get('/', async (req, res) => {
  // Simple auth middleware inline for speed
  const token = req.header('x-auth-token');
  if (!token) return res.status(401).json({ msg: 'No token, auth denied' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretcode');
    const family = await Family.findById(decoded.family.id).select('-password');
    res.json(family);
  } catch (err) {
    res.status(401).json({ msg: 'Token is not valid' });
  }
});

module.exports = router;
