const mongoose = require('mongoose');

const turfSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // 👈 નામ યુનિક કર્યું
  address: { type: String, required: true },
  description: { type: String },
  images: [{ type: String }],
  facilities: [{ type: String }],
  openTime: { type: String, default: '06:00' },
  closeTime: { type: String, default: '23:00' },
  basePrice: { type: Number, required: true }, 
  morningPrice: { type: Number, required: true }, // 👈 નવું
  eveningPrice: { type: Number, required: true }, // 👈 નવું
  isActive: { type: Boolean, default: true },
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  upiId: { type: String, default: null },      // UPI ID
  qrCodeUrl: { type: String, default: null },  // QR Code Image URL
}, { timestamps: true });

module.exports = mongoose.model('Turf', turfSchema);