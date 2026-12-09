const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Register API
router.post('/register', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) return res.status(400).json({ message: 'Email or Phone already exists' });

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

// Admin દ્વારા નવો Owner બનાવવા માટે (ફક્ત એક જ વાર)
router.post('/create-owner', async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) return res.status(400).json({ message: 'User already exists' });

    const hashedPassword = await bcrypt.hash(password, 10);

    const owner = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: 'owner',
    });

    res.status(201).json({ message: 'Owner created successfully', owner });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// બધા ઓનર્સની યાદી મેળવવા માટે
router.get('/owners', async (req, res) => {
  try {
    const owners = await User.find({ role: 'owner' }).select('-password');
    res.json({ data: owners });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Login API
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;

    const user = await User.findOne({
      $or: [
        { email: identifier }, 
        { phone: identifier }
      ]
    });

    if (!user) return res.status(400).json({ message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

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


// દરેક ઓનર અને તેમના ટર્ફની યાદી
router.get('/owners-with-turfs', async (req, res) => {
  try {
    const owners = await User.find({ role: 'owner' }).select('-password');
    
    // દરેક ઓનર માટે તેમના ટર્ફ શોધો
    const ownersWithTurfs = await Promise.all(owners.map(async (owner) => {
      const turfs = await require('../models/Turf').find({ ownerId: owner._id }).select('name address');
      return {
        ...owner.toObject(),
        turfs: turfs
      };
    }));

    res.json({ data: ownersWithTurfs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// FCM ટોકન અપડેટ કરવા માટેનું API
router.put('/fcm-token', async (req, res) => {
  try {
    const { fcmToken } = req.body;
    // (અહીં તમે JWT થી યુઝર ID લેશો)
    const mockUserId = "6543a1b2c3d4e5f6a7b8c9d0";
    await User.findByIdAndUpdate(mockUserId, { fcmToken });
    res.json({ message: 'FCM token updated' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;