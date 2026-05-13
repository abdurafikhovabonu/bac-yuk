const Order = require('../models/Order');
const User = require('../models/User');
const mongoose = require('mongoose');

class OrderController {
  async getAll(req, res) {
    try {
      let query = {};
      
      if (req.user.role === 'driver') {
        // Haydovchiga barcha pending yuklarni ko'rsatish
        query = { status: 'pending' };
      } else if (req.user.role === 'client') {
        // Mijozga faqat o'zining buyurtmalarini ko'rsatish
        query = { userId: req.user._id };
      }
      
      const orders = await Order.find(query)
        .sort({ createdAt: -1 }) // Eng oxirgi qo'shilgan birinchi
        .populate('userId', 'name phone email')
        .populate('driverId', 'name phone carType carNumber pricePerKm rating totalTrips');
      
      const enrichedOrders = orders.map(order => {
        const enriched = order.toObject();
        if (enriched.userId) {
          enriched.client = enriched.userId;
          delete enriched.userId;
        }
        return enriched;
      });
      
      res.json(enrichedOrders);
    } catch (error) {
      console.error('Error in getAll:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async getById(req, res) {
    try {
      const { id } = req.params;

      if (!id || id === 'undefined') {
        return res.status(400).json({ error: 'Invalid order ID format' });
      }

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid order ID format' });
      }

      const order = await Order.findById(id)
        .populate('userId', 'name phone email')
        .populate('driverId', 'name phone carType carNumber pricePerKm rating totalTrips');

      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const uid = req.user._id.toString();
      const ownerId = order.userId?._id?.toString?.() || order.userId?.toString?.();
      const assignedDriverId = order.driverId?._id?.toString?.() || order.driverId?.toString?.();
      const contractDriverId = order.contract?.driverId?.toString?.();

      const isOwner = ownerId === uid;
      const isAssignedDriver = assignedDriverId === uid;
      const isContractDriver = contractDriverId === uid;
      const isDriverBrowsingPending =
        req.user.role === 'driver' && order.status === 'pending';

      if (
        req.user.role !== 'admin' &&
        !isOwner &&
        !isAssignedDriver &&
        !isContractDriver &&
        !isDriverBrowsingPending
      ) {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      const enriched = order.toObject();
      if (enriched.userId) {
        enriched.client = enriched.userId;
        delete enriched.userId;
      }

      res.json(enriched);
    } catch (error) {
      console.error('Error in getById:', error);
      res.status(500).json({ error: error.message });
    }
  }
  async create(req, res) {
    try {
      const { from, to, cargo, weight, price, description, phone } = req.body;
      
      const newOrder = await Order.create({
        from,
        to,
        cargo,
        weight,
        price: parseInt(price) || 0,
        description: description || '',
        status: 'pending',
        userId: req.user._id,
        phone: phone || req.user.phone,
        createdAt: new Date()
      });
      
      // Yangi yaratilgan orderni populate qilib qaytarish
      const populatedOrder = await Order.findById(newOrder._id)
        .populate('userId', 'name phone email');
      
      const result = populatedOrder.toObject();
      if (result.userId) {
        result.client = result.userId;
        delete result.userId;
      }
      
      res.status(201).json(result);
    } catch (error) {
      console.error('Error in create:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async update(req, res) {
    try {
      const { id } = req.params;
      
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid order ID format' });
      }
      
      const order = await Order.findById(id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const uid = req.user._id.toString();
      const isOwner = order.userId.toString() === uid;
      const isAdmin = req.user.role === 'admin';
      const canDriverWithdraw =
        req.user.role === 'driver' &&
        order.status === 'negotiation' &&
        order.contract?.driverId?.toString() === uid;

      if (!isOwner && !isAdmin && !canDriverWithdraw) {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      const updatePayload =
        canDriverWithdraw && !isOwner && !isAdmin
          ? { status: 'pending', contract: null, driverId: null, updatedAt: new Date() }
          : { ...req.body, updatedAt: new Date() };

      const updatedOrder = await Order.findByIdAndUpdate(
        id,
        updatePayload,
        { new: true, runValidators: true }
      ).populate('userId', 'name phone email')
        .populate('driverId', 'name phone carType carNumber pricePerKm rating');
      
      const enriched = updatedOrder.toObject();
      if (enriched.userId) {
        enriched.client = enriched.userId;
        delete enriched.userId;
      }
      
      res.json(enriched);
    } catch (error) {
      console.error('Error in update:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async delete(req, res) {
    try {
      const { id } = req.params;
      
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid order ID format' });
      }
      
      const order = await Order.findById(id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      if (order.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      await Order.findByIdAndDelete(id);
      res.json({ message: 'Order deleted successfully' });
    } catch (error) {
      console.error('Error in delete:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async createContract(req, res) {
    try {
      const { id } = req.params;
      
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid order ID format' });
      }
      
      const order = await Order.findById(id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      if (req.user.role !== 'driver') {
        return res.status(403).json({ error: 'Only drivers can submit proposals' });
      }

      if (order.userId.toString() === req.user._id.toString()) {
        return res.status(400).json({ error: 'Cannot propose on your own order' });
      }

      if (!['pending', 'negotiation'].includes(order.status)) {
        return res.status(400).json({ error: 'This order is not open for proposals' });
      }

      const { price, terms, deliveryDate } = req.body;
      const priceNum = parseInt(String(price), 10);
      if (Number.isNaN(priceNum) || priceNum < 0) {
        return res.status(400).json({ error: 'Valid price is required' });
      }

      const driver = await User.findById(req.user._id);
      
      const contract = {
        driverId: req.user._id,
        driverName: req.user.name,
        driverPhone: req.user.phone,
        carType: driver?.carType || '',
        carNumber: driver?.carNumber || '',
        clientId: order.userId,
        price: priceNum,
        terms: terms || '',
        deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
        status: 'pending',
        messages: [],
        createdAt: new Date()
      };
      
      order.contract = contract;
      order.status = 'negotiation';
      order.driverId = req.user._id;
      order.updatedAt = new Date();
      
      await order.save();
      
      // Populate qilib qaytarish
      const populatedOrder = await Order.findById(id)
        .populate('userId', 'name phone email')
        .populate('driverId', 'name phone carType carNumber pricePerKm rating');
      
      const enriched = populatedOrder.toObject();
      if (enriched.userId) {
        enriched.client = enriched.userId;
        delete enriched.userId;
      }
      
      res.json(enriched);
    } catch (error) {
      console.error('Error in createContract:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async acceptContract(req, res) {
    try {
      const { id } = req.params;
      
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid order ID format' });
      }
      
      const order = await Order.findById(id);
      if (!order || !order.contract) {
        return res.status(404).json({ error: 'Contract not found' });
      }
      
      // Faqat mijoz yoki admin qabul qilishi mumkin
      if (order.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      order.contract.status = 'accepted';
      order.status = 'accepted';
      order.driverId = order.contract.driverId;
      order.price = order.contract.price;
      order.updatedAt = new Date();
      
      await order.save();
      
      const populatedOrder = await Order.findById(id)
        .populate('userId', 'name phone email')
        .populate('driverId', 'name phone carType carNumber pricePerKm rating');
      
      const enriched = populatedOrder.toObject();
      if (enriched.userId) {
        enriched.client = enriched.userId;
        delete enriched.userId;
      }
      
      res.json(enriched);
    } catch (error) {
      console.error('Error in acceptContract:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async sendMessage(req, res) {
    try {
      const { id } = req.params;
      const { message } = req.body;
      
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ error: 'Invalid order ID format' });
      }
      
      const order = await Order.findById(id);
      if (!order || !order.contract) {
        return res.status(404).json({ error: 'Contract not found' });
      }

      const uid = req.user._id.toString();
      const ownerId = order.userId.toString();
      const contractDriverId = order.contract.driverId?.toString?.();
      const isParticipant =
        ownerId === uid ||
        contractDriverId === uid ||
        req.user.role === 'admin';

      if (!isParticipant) {
        return res.status(403).json({ error: 'Unauthorized' });
      }

      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message is required' });
      }

      const newMessage = {
        userId: req.user._id,
        userName: req.user.name,
        userRole: req.user.role,
        message: message.trim(),
        timestamp: new Date()
      };

      if (!order.contract.messages) {
        order.contract.messages = [];
      }

      order.contract.messages.push(newMessage);
      order.updatedAt = new Date();
      await order.save();

      const populatedOrder = await Order.findById(id)
        .populate('userId', 'name phone email')
        .populate('driverId', 'name phone carType carNumber pricePerKm rating');

      const enriched = populatedOrder.toObject();
      if (enriched.userId) {
        enriched.client = enriched.userId;
        delete enriched.userId;
      }

      res.json(enriched);
    } catch (error) {
      console.error('Error in sendMessage:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async getMyProposals(req, res) {
    try {
      if (req.user.role !== 'driver') {
        return res.status(403).json({ error: 'Only drivers can view proposals' });
      }

      const proposals = await Order.find({
        $or: [
          { driverId: req.user._id },
          { 'contract.driverId': req.user._id }
        ]
      })
      .sort({ createdAt: -1 })
      .populate('userId', 'name phone email');
      
      const enriched = proposals.map(proposal => {
        const prop = proposal.toObject();
        if (prop.userId) {
          prop.client = prop.userId;
          delete prop.userId;
        }
        return prop;
      });
      
      res.json(enriched);
    } catch (error) {
      console.error('Error in getMyProposals:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  // getMyProposals uchun alohida route (GET /api/orders/my-proposals)
  async getMyProposalsOnly(req, res) {
    try {
      const proposals = await Order.find({ 
        driverId: req.user._id 
      }).populate('userId', 'name phone email');
      
      const enriched = proposals.map(p => {
        const prop = p.toObject();
        if (prop.userId) {
          prop.client = prop.userId;
          delete prop.userId;
        }
        return prop;
      });
      
      res.json(enriched);
    } catch (error) {
      console.error('Error in getMyProposalsOnly:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  // Haydovchi taklif qilgan orderlarni olish
  async getDriverProposals(req, res) {
    try {
      if (req.user.role !== 'driver') {
        return res.status(403).json({ error: 'Only drivers can view proposals' });
      }

      const proposals = await Order.find({
        'contract.driverId': req.user._id,
        status: 'negotiation'
      }).populate('userId', 'name phone email');
      
      const enriched = proposals.map(p => {
        const prop = p.toObject();
        if (prop.userId) {
          prop.client = prop.userId;
          delete prop.userId;
        }
        return prop;
      });
      
      res.json(enriched);
    } catch (error) {
      console.error('Error in getDriverProposals:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new OrderController();