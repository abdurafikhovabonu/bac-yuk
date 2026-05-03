const FileDb = require('../utils/fileDb');
const ordersDb = new FileDb('orders.json');
const driversDb = new FileDb('drivers.json');
const usersDb = new FileDb('users.json');

class OrderController {
  async getAll(req, res) {
    try {
      let orders = ordersDb.findAll();
      
      // Haydovchi uchun - barcha yuk elonlari
      if (req.user.role === 'driver') {
        orders = orders.filter(o => o.status === 'pending');
      } 
      // Mijoz uchun - faqat o'zining buyurtmalari
      else if (req.user.role === 'client') {
        orders = orders.filter(o => o.userId === req.user.id);
      }
      
      // Haydovchi ma'lumotlarini qo'shish
      const enrichedOrders = orders.map(order => {
        if (order.driverId) {
          const driver = driversDb.findById(order.driverId);
          if (driver) {
            order.driver = {
              id: driver.id,
              name: driver.name,
              carType: driver.carType,
              phone: driver.phone
            };
          }
        }
        // Mijoz ma'lumotlarini qo'shish (haydovchi uchun)
        if (req.user.role === 'driver' && order.userId) {
          const user = usersDb.findById(order.userId);
          if (user) {
            order.client = {
              id: user.id,
              name: user.name,
              phone: user.phone
            };
          }
        }
        return order;
      });
      
      res.json(enrichedOrders);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  async getById(req, res) {
    try {
      const order = ordersDb.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      // Mijoz ma'lumotlarini qo'shish (haydovchi uchun)
      if (req.user.role === 'driver' && order.userId) {
        const user = usersDb.findById(order.userId);
        if (user) {
          order.client = {
            id: user.id,
            name: user.name,
            phone: user.phone
          };
        }
      }
      
      res.json(order);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  async create(req, res) {
    try {
      const { from, to, cargo, weight, price, description, date } = req.body;
      
      const newOrder = ordersDb.create({
        from,
        to,
        cargo,
        weight,
        price: parseInt(price),
        description: description || '',
        date: date || new Date().toISOString(),
        status: 'pending',
        userId: req.user.id,
        driverId: null,
        contract: null // Shartnoma ma'lumotlari
      });
      
      res.status(201).json(newOrder);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  async update(req, res) {
    try {
      const order = ordersDb.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      // Check permissions
      if (order.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      const updatedOrder = ordersDb.update(req.params.id, req.body);
      res.json(updatedOrder);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  async delete(req, res) {
    try {
      const order = ordersDb.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      // Check permissions
      if (order.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      ordersDb.delete(req.params.id);
      res.json({ message: 'Order deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  async assignDriver(req, res) {
    try {
      const { driverId } = req.body;
      const orderId = req.params.id;
      
      const order = ordersDb.findById(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      const driver = driversDb.findById(driverId);
      if (!driver) {
        return res.status(404).json({ error: 'Driver not found' });
      }
      
      const updatedOrder = ordersDb.update(orderId, {
        driverId: parseInt(driverId),
        status: 'accepted',
        assignedAt: new Date().toISOString()
      });
      
      res.json(updatedOrder);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  // Yangi: Shartnoma tuzish
  async createContract(req, res) {
    try {
      const orderId = req.params.id;
      const { price, terms, deliveryDate } = req.body;
      
      const order = ordersDb.findById(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      const contract = {
        id: Date.now(),
        driverId: req.user.id,
        clientId: order.userId,
        orderId: parseInt(orderId),
        price: price,
        terms: terms,
        deliveryDate: deliveryDate,
        status: 'pending', // pending, accepted, rejected, completed
        createdAt: new Date().toISOString(),
        messages: [] // Xabarlar uchun
      };
      
      const updatedOrder = ordersDb.update(orderId, {
        contract: contract,
        status: 'negotiation'
      });
      
      res.json(updatedOrder);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  // Yangi: Shartnomani qabul qilish
  async acceptContract(req, res) {
    try {
      const orderId = req.params.id;
      
      const order = ordersDb.findById(orderId);
      if (!order || !order.contract) {
        return res.status(404).json({ error: 'Contract not found' });
      }
      
      order.contract.status = 'accepted';
      order.status = 'accepted';
      order.driverId = order.contract.driverId;
      order.price = order.contract.price;
      
      const updatedOrder = ordersDb.update(orderId, order);
      res.json(updatedOrder);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
  
  // Yangi: Xabar yuborish
async sendMessage(req, res) {
  try {
    const orderId = req.params.id;
    const { message } = req.body;
    
    console.log('Sending message to order:', orderId);
    console.log('Message:', message);
    
    const order = ordersDb.findById(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    
    if (!order.contract) {
      return res.status(404).json({ error: 'Contract not found' });
    }
    
    const newMessage = {
      id: Date.now(),
      userId: req.user.id,
      userName: req.user.name,
      userRole: req.user.role,
      message: message,
      timestamp: new Date().toISOString()
    };
    
    if (!order.contract.messages) {
      order.contract.messages = [];
    }
    
    order.contract.messages.push(newMessage);
    const updatedOrder = ordersDb.update(orderId, order);
    
    console.log('Message sent successfully');
    res.json(updatedOrder);
  } catch (error) {
    console.error('Error in sendMessage:', error);
    res.status(500).json({ error: error.message });
  }
}
  // Yangi: Mening takliflarim (haydovchi uchun)
  async getMyProposals(req, res) {
    try {
      const allOrders = ordersDb.findAll();
      const proposals = allOrders.filter(order => 
        order.contract && order.contract.driverId === req.user.id
      );
      res.json(proposals);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new OrderController();