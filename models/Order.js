const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: { type: String },
  userRole: { type: String },
  message: { type: String },
  timestamp: { type: Date, default: Date.now }
}, { _id: true });

const contractSchema = new mongoose.Schema({
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  driverName: { type: String },
  driverPhone: { type: String },
  carType: { type: String },
  carNumber: { type: String },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  price: { type: Number },
  terms: { type: String },
  deliveryDate: { type: Date },
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  messages: [messageSchema],
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const orderSchema = new mongoose.Schema({
  from: { type: String, required: true },
  to: { type: String, required: true },
  cargo: { type: String, required: true },
  weight: { type: String, required: true },
  price: { type: Number, required: true },
  description: { type: String },
  date: { type: Date },
  status: { 
    type: String, 
    enum: ['pending', 'negotiation', 'accepted', 'completed', 'cancelled'], 
    default: 'pending' 
  },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  phone: { type: String },
  contract: contractSchema,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

function attachContractId(ret) {
  if (ret.contract && ret.contract._id != null) {
    ret.contract.id = ret.contract._id.toString();
  }
}

orderSchema.set('toJSON', {
  virtuals: true,
  transform(_doc, ret) {
    attachContractId(ret);
    return ret;
  }
});

orderSchema.set('toObject', {
  virtuals: true,
  transform(_doc, ret) {
    attachContractId(ret);
    return ret;
  }
});

module.exports = mongoose.model('Order', orderSchema);