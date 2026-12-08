const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingCode: { type: String, required: true, unique: true },
  turfId: { type: mongoose.Schema.Types.ObjectId, ref: 'Turf', required: true },
  turfName: { type: String, required: true }, // ઝડપી એક્સેસ માટે
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, required: true },
  userPhone: { type: String, required: true },
  date: { type: Date, required: true },
  slots: [{ type: String }], // સ્લોટની લિસ્ટ (જેમ કે "06:00-07:00")
  totalAmount: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'confirmed', 'cancelled', 'completed'], 
    default: 'pending' 
  },
  paymentStatus: { 
    type: String, 
    enum: ['pending', 'paid', 'failed', 'refunded'], 
    default: 'pending' 
  },
  paymentMethod: { type: String } // 'cash' અથવા 'razorpay'
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);