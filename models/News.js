const mongoose = require('mongoose');

const newsSchema = new mongoose.Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  summary: { type: String, required: true },
  content: { type: String, required: true },
  image: { type: String },
  category: { type: String, enum: ['yangilik', 'maslahat', 'hamkorlik', 'aksiya'], default: 'yangilik' },
  views: { type: Number, default: 0 },
  author: { type: String, default: 'Yukchi.uz Admin' },
  published: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('News', newsSchema);