const express = require('express');
const router = express.Router();
const Turf = require('../models/Turf');

// 1. બધા ટર્ફ જોવા માટેનું API (યુઝર એપ માટે)
router.get('/', async (req, res) => {
  try {
    const turfs = await Turf.find({ isActive: true });
    res.json({ data: turfs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. નવો ટર્ફ ઉમેરવા માટેનું API (એડમિન માટે)
router.post('/', async (req, res) => {
  try {
    const { name, address, morningPrice, eveningPrice, ownerId } = req.body;
    
    console.log('📥 Received turf data:', req.body); // 👈 ડિબગ લોગ

    if (!name || !address || !morningPrice || !eveningPrice) {
      return res.status(400).json({ message: 'Name, address, morning price and evening price are required' });
    }

    const existingTurf = await Turf.findOne({ name });
    if (existingTurf) {
      return res.status(400).json({ message: 'Turf with this name already exists' });
    }

    const turf = await Turf.create({
      name,
      address,
      description: req.body.description || '',
      morningPrice: Number(morningPrice),
      eveningPrice: Number(eveningPrice),
      basePrice: Number(morningPrice),
      ownerId: ownerId || null,
    });
    
    console.log('✅ Turf created:', turf); // 👈 ડિબગ લોગ
    
    res.status(201).json({ message: 'Turf created successfully', data: turf });
  } catch (error) {
    console.error('❌ Error creating turf:', error); // 👈 ડિબગ લોગ
    res.status(500).json({ message: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const turfs = await Turf.find({ isActive: true })
      .populate('ownerId', 'name phone'); // 👈 Owner નું નામ અને ફોન લાવો
    res.json({ data: turfs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. ટર્ફ અપડેટ કરવા માટે
router.put('/:id', async (req, res) => {
  try {
    const { name, address, morningPrice, eveningPrice, ownerId } = req.body;

    if (!name || !address) {
      return res.status(400).json({ message: 'Name and address are required' });
    }

    const turf = await Turf.findByIdAndUpdate(
      req.params.id,
      {
        name,
        address,
        description: req.body.description || '',
        morningPrice: Number(morningPrice),
        eveningPrice: Number(eveningPrice),
        basePrice: Number(morningPrice),
        ownerId: ownerId || null,
      },
      { new: true }
    );

    if (!turf) {
      return res.status(404).json({ message: 'Turf not found' });
    }

    res.json({ message: 'Turf updated successfully', data: turf });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 4. ટર્ફ ડિલીટ કરવા માટે
router.delete('/:id', async (req, res) => {
  try {
    const turf = await Turf.findByIdAndDelete(req.params.id);
    if (!turf) {
      return res.status(404).json({ message: 'Turf not found' });
    }
    res.json({ message: 'Turf deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;