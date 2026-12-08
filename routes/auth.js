const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs'); // (પાસવર્ડ એન્ક્રિપ્ટ કરવા માટે પછી ઇન્સ્ટોલ કરીશું)
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Register API
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // ચેક કરો કે યુઝર પહેલેથી છે કે નહીં
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) return res.status(400).json({ message: 'Email or Phone already exists' });

    // પાસવર્ડ હેશ કરો
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: 'user'
    });

    res.status(201).json({ message: 'User registered successfully', userId: user._id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Login API
// Login API
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body; // 👈 'phone' ની જગ્યાએ 'identifier' લઈશું

    // ચેક કરો કે ઇનપુટ ઇમેઇલ છે કે ફોન નંબર
    const user = await User.findOne({
      $or: [
        { email: identifier }, 
        { phone: identifier }
      ]
    });

    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

    // ટોકન બનાવો
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;