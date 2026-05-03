const FileDb = require('../utils/fileDb');
const ordersDb = new FileDb('orders.json');
const driversDb = new FileDb('drivers.json');
const usersDb = new FileDb('users.json');

class OrderController {
  async getAll(req, res) {
    try {
      let orders = ordersDb.findAll();
      
      // Rolga qarab filtrlash
      if (req.user.role === 'driver') {
        orders = orders.filter(o => o.status === 'pending');
      } else if (req.user.role === 'client') {
        orders = orders.filter(o => o.userId === req.user.id);
      }
      
      // Ma'lumotlarni boyitish
      const enrichedOrders = orders.map(order => {
        const enrichedOrder = { ...order };
        
        // Mijoz ma'lumotlari
        if (enrichedOrder.userId) {
          const user = usersDb.findById(enrichedOrder.userId);
          if (user) {
            enrichedOrder.client = {
              id: user.id,
              name: user.name,
              phone: user.phone,
              email: user.email
            };
          }
        }
        
        // Haydovchi ma'lumotlari - driverId orqali
        if (enrichedOrder.driverId) {
          const driver = driversDb.findById(enrichedOrder.driverId);
          if (driver) {
            enrichedOrder.driver = {
              id: driver.id,
              name: driver.name,
              phone: driver.phone,
              email: driver.email,
              carType: driver.carType,
              carNumber: driver.carNumber,
              pricePerKm: driver.pricePerKm,
              rating: driver.rating || 4.5,
              totalTrips: driver.totalTrips || 0
            };
          }
        }
        
        // Contract orqali haydovchi ma'lumotlari (agar driverId yo'q bo'lsa)
        if (enrichedOrder.contract && enrichedOrder.contract.driverId && !enrichedOrder.driverId) {
          const driver = driversDb.findById(enrichedOrder.contract.driverId);
          if (driver) {
            enrichedOrder.driver = {
              id: driver.id,
              name: driver.name,
              phone: driver.phone,
              email: driver.email,
              carType: driver.carType,
              carNumber: driver.carNumber,
              pricePerKm: driver.pricePerKm,
              rating: driver.rating || 4.5,
              totalTrips: driver.totalTrips || 0
            };
            enrichedOrder.driverId = driver.id;
          }
        }
        
        return enrichedOrder;
      });
      
      res.json(enrichedOrders);
    } catch (error) {
      console.error('Error in getAll:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async getById(req, res) {
    try {
      const order = ordersDb.findById(parseInt(req.params.id));
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      const enrichedOrder = { ...order };
      
      // Mijoz ma'lumotlari
      if (enrichedOrder.userId) {
        const user = usersDb.findById(enrichedOrder.userId);
        if (user) {
          enrichedOrder.client = {
            id: user.id,
            name: user.name,
            phone: user.phone,
            email: user.email
          };
        }
      }
      
      // Haydovchi ma'lumotlari - driverId orqali
      if (enrichedOrder.driverId) {
        const driver = driversDb.findById(enrichedOrder.driverId);
        if (driver) {
          enrichedOrder.driver = {
            id: driver.id,
            name: driver.name,
            phone: driver.phone,
            email: driver.email,
            carType: driver.carType,
            carNumber: driver.carNumber,
            pricePerKm: driver.pricePerKm,
            rating: driver.rating || 4.5,
            totalTrips: driver.totalTrips || 0
          };
        }
      }
      
      // Contract orqali haydovchi ma'lumotlari
      if (enrichedOrder.contract && enrichedOrder.contract.driverId && !enrichedOrder.driverId) {
        const driver = driversDb.findById(enrichedOrder.contract.driverId);
        if (driver) {
          enrichedOrder.driver = {
            id: driver.id,
            name: driver.name,
            phone: driver.phone,
            email: driver.email,
            carType: driver.carType,
            carNumber: driver.carNumber,
            pricePerKm: driver.pricePerKm,
            rating: driver.rating || 4.5,
            totalTrips: driver.totalTrips || 0
          };
          enrichedOrder.driverId = driver.id;
        }
      }
      
      // Agar contract mavjud bo'lsa va driverId mavjud bo'lsa, driver ma'lumotlarini yangilash
      if (enrichedOrder.contract && enrichedOrder.contract.driverId && enrichedOrder.driverId) {
        const driver = driversDb.findById(enrichedOrder.contract.driverId);
        if (driver && (!enrichedOrder.driver || enrichedOrder.driver.id !== driver.id)) {
          enrichedOrder.driver = {
            id: driver.id,
            name: driver.name,
            phone: driver.phone,
            email: driver.email,
            carType: driver.carType,
            carNumber: driver.carNumber,
            pricePerKm: driver.pricePerKm,
            rating: driver.rating || 4.5,
            totalTrips: driver.totalTrips || 0
          };
        }
      }
      
      res.json(enrichedOrder);
    } catch (error) {
      console.error('Error in getById:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async create(req, res) {
    try {
      const { from, to, cargo, weight, price, description, date, phone } = req.body;
      
      const newOrder = ordersDb.create({
        from,
        to,
        cargo,
        weight,
        price: parseInt(price) || 0,
        description: description || '',
        date: date || new Date().toISOString(),
        status: 'pending',
        userId: req.user.id,
        driverId: null,
        contract: null,
        phone: phone || req.user.phone || '',
        createdAt: new Date().toISOString()
      });
      
      res.status(201).json(newOrder);
    } catch (error) {
      console.error('Error in create:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async update(req, res) {
    try {
      const orderId = parseInt(req.params.id);
      const order = ordersDb.findById(orderId);
      
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      // Check permissions
      if (order.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      const updatedOrder = ordersDb.update(orderId, req.body);
      res.json(updatedOrder);
    } catch (error) {
      console.error('Error in update:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async delete(req, res) {
    try {
      const orderId = parseInt(req.params.id);
      const order = ordersDb.findById(orderId);
      
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      // Check permissions
      if (order.userId !== req.user.id && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized' });
      }
      
      ordersDb.delete(orderId);
      res.json({ message: 'Order deleted successfully' });
    } catch (error) {
      console.error('Error in delete:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async assignDriver(req, res) {
    try {
      const { driverId } = req.body;
      const orderId = parseInt(req.params.id);
      
      const order = ordersDb.findById(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      const driver = driversDb.findById(parseInt(driverId));
      if (!driver) {
        return res.status(404).json({ error: 'Driver not found' });
      }
      
      const updatedOrder = ordersDb.update(orderId, {
        driverId: parseInt(driverId),
        status: 'accepted',
        assignedAt: new Date().toISOString(),
        driver: {
          id: driver.id,
          name: driver.name,
          phone: driver.phone,
          carType: driver.carType,
          carNumber: driver.carNumber,
          pricePerKm: driver.pricePerKm,
          rating: driver.rating
        }
      });
      
      res.json(updatedOrder);
    } catch (error) {
      console.error('Error in assignDriver:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async createContract(req, res) {
    try {
      const orderId = parseInt(req.params.id);
      const { price, terms, deliveryDate } = req.body;
      
      const order = ordersDb.findById(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }
      
      const driver = driversDb.findById(req.user.id);
      
      const contract = {
        id: Date.now(),
        driverId: req.user.id,
        driverName: req.user.name,
        driverPhone: req.user.phone,
        carType: driver?.carType || '',
        carNumber: driver?.carNumber || '',
        clientId: order.userId,
        orderId: orderId,
        price: parseInt(price),
        terms: terms || '',
        deliveryDate: deliveryDate,
        status: 'pending',
        createdAt: new Date().toISOString(),
        messages: []
      };
      
      const updatedOrder = ordersDb.update(orderId, {
        contract: contract,
        status: 'negotiation'
      });
      
      res.json(updatedOrder);
    } catch (error) {
      console.error('Error in createContract:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async acceptContract(req, res) {
    try {
      const orderId = parseInt(req.params.id);
      
      const order = ordersDb.findById(orderId);
      if (!order || !order.contract) {
        return res.status(404).json({ error: 'Contract not found' });
      }
      
      // Haydovchi ma'lumotlarini olish
      const driver = driversDb.findById(order.contract.driverId);
      
      // Contract ma'lumotlarini asosiy buyurtmaga ko'chirish
      order.contract.status = 'accepted';
      order.status = 'accepted';
      order.driverId = order.contract.driverId;
      order.price = order.contract.price;
      order.assignedAt = new Date().toISOString();
      
      // Driver ma'lumotlarini qo'shish
      if (driver) {
        order.driver = {
          id: driver.id,
          name: driver.name,
          phone: driver.phone,
          email: driver.email,
          carType: driver.carType,
          carNumber: driver.carNumber,
          pricePerKm: driver.pricePerKm,
          rating: driver.rating || 4.5,
          totalTrips: driver.totalTrips || 0
        };
      } else {
        order.driver = {
          id: order.contract.driverId,
          name: order.contract.driverName || 'Haydovchi',
          phone: order.contract.driverPhone || '',
          carType: order.contract.carType || '',
          carNumber: order.contract.carNumber || '',
          pricePerKm: order.contract.price || 0
        };
      }
      
      const updatedOrder = ordersDb.update(orderId, order);
      
      res.json(updatedOrder);
    } catch (error) {
      console.error('Error in acceptContract:', error);
      res.status(500).json({ error: error.message });
    }
  }
  
  async sendMessage(req, res) {
    try {
      const orderId = parseInt(req.params.id);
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
  
  async getMyProposals(req, res) {
    try {
      const allOrders = ordersDb.findAll();
      const proposals = allOrders.filter(order => 
        order.contract && order.contract.driverId === req.user.id
      ).map(order => {
        // Mijoz ma'lumotlarini qo'shish
        if (order.userId) {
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
      res.json(proposals);
    } catch (error) {
      console.error('Error in getMyProposals:', error);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new OrderController();