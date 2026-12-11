const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Turf = require('../models/Turf');
const User = require('../models/User'); // 👈 User ઇમ્પોર્ટ
const { sendNotification, sendToTopic } = require('../notificationService'); // 👈 નોટિફિકેશન સર્વિસ ઇમ્પોર્ટ

// 1. ચોક્કસ ટર્ફ અને તારીખ માટે ઉપલબ્ધ સ્લોટ્સ ચેક કરવા માટેનું API
router.get('/availability', async (req, res) => {
  try {
    const { turfId, date } = req.query;

    if (!turfId || !date) {
      return res.status(400).json({ message: 'Turf ID and Date are required' });
    }

    const turf = await Turf.findById(turfId);
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    const bookings = await Booking.find({ 
      turfId, 
      date: new Date(date),
      status: { $ne: 'cancelled' }
    });

    let bookedSlots = [];
    bookings.forEach(b => {
      bookedSlots = [...bookedSlots, ...b.slots];
    });

    const allSlots = [
      "07:00-08:00", "08:00-09:00", "09:00-10:00", "10:00-11:00",
      "11:00-12:00", "12:00-13:00", "13:00-14:00", "14:00-15:00",
      "15:00-16:00", "16:00-17:00", "17:00-18:00", "18:00-19:00",
      "19:00-20:00", "20:00-21:00", "21:00-22:00", "22:00-23:00",
      "23:00-00:00", "00:00-01:00", "01:00-02:00", "02:00-03:00"
    ];

    const slotsWithStatus = allSlots.map(slot => {
      const startHour = parseInt(slot.split(':')[0]);
      
      let price;
      if (startHour >= 18 || startHour < 3) {
        price = turf.eveningPrice; 
      } else {
        price = turf.morningPrice; 
      }
      
      return {
        slot,
        status: bookedSlots.includes(slot) ? 'booked' : 'available',
        price: price 
      };
    });

    res.json({ date, turfId, slots: slotsWithStatus });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. નવી બુકિંગ કરવા માટેનું API
router.post('/', async (req, res) => {
  try {
    const { turfId, date, slots, totalAmount } = req.body;
    
    const turf = await Turf.findById(turfId);
    if (!turf) return res.status(404).json({ message: 'Turf not found' });

    const existingBooking = await Booking.findOne({
      turfId,
      date: new Date(date),
      slots: { $in: slots },
      status: { $ne: 'cancelled' }
    });

    if (existingBooking) {
      return res.status(400).json({ message: 'This slot is already booked. Please select another slot.' });
    }

    const mockUserId = "6543a1b2c3d4e5f6a7b8c9d0"; 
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

    // 👇 નોટિફિકેશન મોકલો
    try {
      const user = await User.findById(mockUserId);
      
      // 1. યુઝરને કન્ફર્મેશન
      if (user && user.fcmToken) {
        await sendNotification(
          user.fcmToken,
          'Booking Confirmed! 🎉',
          `Your booking at ${turf.name} on ${date} is confirmed.`,
          { type: 'booking_confirmed', bookingId: newBooking._id.toString() }
        );
      }

      // 2. એડમિનને નોટિફિકેશન
      await sendToTopic(
        'admin',
        'New Booking! 🏏',
        `${user ? user.name : 'A user'} booked ${slots.length} slot(s) at ${turf.name}.`,
        { type: 'new_booking' }
      );
    } catch (notifError) {
      console.error('Notification error:', notifError);
    }

    res.status(201).json({ 
      message: 'Booking confirmed!', 
      booking: newBooking 
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. એડમિન ડેશબોર્ડના સ્ટેટ્સ માટેનું API
router.get('/admin/stats', async (req, res) => {
  try {
    const totalBookings = await Booking.countDocuments();
    
    const paidBookings = await Booking.find({ status: 'confirmed' });
    const totalRevenue = paidBookings.reduce((sum, b) => sum + b.totalAmount, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayBookings = await Booking.countDocuments({
      createdAt: { $gte: today }
    });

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

// 4. બધી બુકિંગ જોવા માટેનું API
router.get('/', async (req, res) => {
  try {
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json({ data: bookings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 5. બુકિંગ કેન્સલ કરવા માટેનું API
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

// Owner ના ટર્ફની બુકિંગ જોવા માટે
router.get('/owner/:ownerId', async (req, res) => {
  try {
    const turfs = await Turf.find({ ownerId: req.params.ownerId });
    const turfIds = turfs.map(t => t._id);

    const bookings = await Booking.find({ turfId: { $in: turfIds } })
      .sort({ createdAt: -1 });

    res.json({ data: bookings, turfs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 6. બુકિંગ ડિલીટ કરવા માટેનું API
router.delete('/:id', async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    res.json({ message: 'Booking deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;