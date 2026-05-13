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
    
    console.log('=== GET BY ID ===');
    console.log('Order ID:', id);
    
    // ID validatsiyasi
    if (!id || id === 'undefined') {
      console.log('Invalid ID format');
      return res.status(400).json({ error: 'Invalid order ID format' });
    }
    
    // ObjectId validatsiyasi
    if (!mongoose.Types.ObjectId.isValid(id)) {
      console.log('Not a valid ObjectId:', id);
      return res.status(400).json({ error: 'Invalid order ID format' });
    }
    
    const order = await Order.findById(id)
      .populate('userId', 'name phone email')
      .populate('driverId', 'name phone carType carNumber pricePerKm rating totalTrips');
    
    console.log('Order found:', order ? 'YES' : 'NO');
    
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    const enriched = order.toObject();
    if (enriched.userId) {
      enriched.client = enriched.userId;
      delete enriched.userId;
    }
    
    console.log('Sending response with client data');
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
      
      // Ruxsatni tekshirish
      if (order.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      const updatedOrder = await Order.findByIdAndUpdate(
        id,
        { ...req.body, updatedAt: new Date() },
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
      
      const { price, terms, deliveryDate } = req.body;
      const driver = await User.findById(req.user._id);
      
      const contract = {
        driverId: req.user._id,
        driverName: req.user.name,
        driverPhone: req.user.phone,
        carType: driver?.carType || '',
        carNumber: driver?.carNumber || '',
        clientId: order.userId,
        price: parseInt(price),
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
      
      const newMessage = {
        id: new mongoose.Types.ObjectId(),
        userId: req.user._id,
        userName: req.user.name,
        userRole: req.user.role,
        message: message,
        timestamp: new Date()
      };
      
      if (!order.contract.messages) {
        order.contract.messages = [];
      }
      
      order.contract.messages.push(newMessage);
      order.updatedAt = new Date();
      await order.save();
      
      res.json(order);
    } catch (error) {
      console.error('Error in sendMessage:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async getMyProposals(req, res) {
    try {
      console.log('=== GET MY PROPOSALS ===');
      console.log('Driver ID:', req.user._id);
      console.log('Driver role:', req.user.role);
      
      // Haydovchi taklif qilgan barcha buyurtmalar
      const proposals = await Order.find({
        $or: [
          { driverId: req.user._id },
          { 'contract.driverId': req.user._id }
        ]
      })
      .sort({ createdAt: -1 })
      .populate('userId', 'name phone email');
      
      console.log(`Found ${proposals.length} proposals`);
      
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