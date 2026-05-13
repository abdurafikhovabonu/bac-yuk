const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['client', 'driver', 'admin'], default: 'client' },
  token: { type: String },
  // Driver specific fields
  carType: { type: String },
  carNumber: { type: String },
  pricePerKm: { type: Number },
  rating: { type: Number, default: 0 },
  totalTrips: { type: Number, default: 0 },
  available: { type: Boolean, default: true },
  completionRate: { type: Number, default: 0 },
  experience: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);