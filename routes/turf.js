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
    const { name, address, morningPrice, eveningPrice } = req.body;
    
    if (!name || !address || !morningPrice || !eveningPrice) {
      return res.status(400).json({ message: 'Name, address, morning price and evening price are required' });
    }

    // 👇 ચેક કરો કે આ નામનો ટર્ફ પહેલેથી છે કે નહીં
    const existingTurf = await Turf.findOne({ name });
    if (existingTurf) {
      return res.status(400).json({ message: 'Turf with this name already exists' });
    }

    const turf = await Turf.create({
      ...req.body,
      basePrice: req.body.basePrice || morningPrice, // જો basePrice ના હોય તો morningPrice વાપરો
    });
    
    res.status(201).json({ message: 'Turf created successfully', data: turf });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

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