const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Turf = require('../models/Turf');

// 1. ચોક્કસ ટર્ફ અને તારીખ માટે ઉપલબ્ધ સ્લોટ્સ ચેક કરવા માટેનું API
router.get('/availability', async (req, res) => {
  try {
    const { turfId, date } = req.query;

    if (!turfId || !date) {
      return res.status(400).json({ message: 'Turf ID and Date are required' });
    }

    // ટર્ફની વિગતો લાવો (ભાવ માટે)
    const turf = await Turf.findById(turfId);
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    // તે દિવસની બધી બુકિંગ શોધો
    const bookings = await Booking.find({ 
      turfId, 
      date: new Date(date),
      status: { $ne: 'cancelled' }
    });

    // બુક થયેલા સ્લોટની લિસ્ટ બનાવો
    let bookedSlots = [];
    bookings.forEach(b => {
      bookedSlots = [...bookedSlots, ...b.slots];
    });

    // 👇 સવારે 7 AM થી રાત્રે 3 AM સુધીના સ્લોટ્સ
    const allSlots = [
      "07:00-08:00", "08:00-09:00", "09:00-10:00", "10:00-11:00",
      "11:00-12:00", "12:00-13:00", "13:00-14:00", "14:00-15:00",
      "15:00-16:00", "16:00-17:00", "17:00-18:00", "18:00-19:00",
      "19:00-20:00", "20:00-21:00", "21:00-22:00", "22:00-23:00",
      "23:00-00:00", "00:00-01:00", "01:00-02:00", "02:00-03:00"
    ];

    // દરેક સ્લોટની સ્થિતિ (status) અને ભાવ નક્કી કરો
    const slotsWithStatus = allSlots.map(slot => {
      const startHour = parseInt(slot.split(':')[0]);
      
      // 👇 લોજિક: 6 PM (18) થી રાત્રે 3 AM (03) સુધી 800, બાકીના 500
      let price;
      if (startHour >= 18 || startHour < 3) {
        // સાંજે 6 થી રાત્રે 3 સુધી
        price = turf.eveningPrice; 
      } else {
        // સવારે 7 થી સાંજે 6 સુધી
        price = turf.morningPrice; 
      }
      
      return {
        slot,
        status: bookedSlots.includes(slot) ? 'booked' : 'available',
        price: price 
      };
    });

    res.json({ 
      date, 
      turfId, 
      slots: slotsWithStatus 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. નવી બુકિંગ કરવા માટેનું API (અહીં ડબલ બુકિંગ ચેક પણ થશે)
router.post('/', async (req, res) => {
  try {
    const { turfId, date, slots, totalAmount } = req.body;
    
    const turf = await Turf.findById(turfId);
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    // ડબલ બુકિંગ ચેક કરો
    const existingBooking = await Booking.findOne({
      turfId,
      date: new Date(date),
      slots: { $in: slots },
      status: { $ne: 'cancelled' }
    });

    if (existingBooking) {
      return res.status(400).json({ message: 'This slot is already booked. Please select another slot.' });
    }

    // ડેમો માટે યુઝર ID
    const mockUserId = "6543a1b2c3d4e5f6a7b8c9d0"; 
    
    // બુકિંગ કોડ બનાવો
    const bookingCode = 'BKG-' + Math.floor(1000 + Math.random() * 9000);

    const newBooking = await Booking.create({
      bookingCode,
      turfId,
      turfName: turf.name,
      userId: mockUserId,
      userName: "Test User",
      userPhone: "9999999999",
      date,
      slots,
      totalAmount,
      status: 'confirmed',
      paymentMethod: 'cash'
    });

    res.status(201).json({ 
      message: 'Booking confirmed!', 
      booking: newBooking 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. બધી બુકિંગ જોવા માટેનું API (એડમિન માટે)
router.get('/', async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json({ data: bookings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// એડમિન ડેશબોર્ડના સ્ટેટ્સ માટેનું API
router.get('/admin/stats', async (req, res) => {
  try {
    const totalBookings = await Booking.countDocuments();
    
    // કુલ કમાણી (ફક્ત કન્ફર્મ થયેલી બુકિંગની)
    const paidBookings = await Booking.find({ status: 'confirmed' });
    const totalRevenue = paidBookings.reduce((sum, b) => sum + b.totalAmount, 0);

    // આજની બુકિંગ
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayBookings = await Booking.countDocuments({
      createdAt: { $gte: today }
    });

    // કુલ ટર્ફ
    const totalTurfs = await Turf.countDocuments();

    res.json({
      totalBookings,
      totalRevenue,
      todayBookings,
      totalTurfs
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// બુકિંગ કેન્સલ કરવા માટેનું API (યુઝર માટે)
router.put('/cancel/:id', async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }

    booking.status = 'cancelled';
    await booking.save();

    res.json({ message: 'Booking cancelled successfully', booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;