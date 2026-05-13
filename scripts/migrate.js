const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const User = require('../models/User');
const Order = require('../models/Order');
const News = require('../models/News');

const connectDB = require('../config/database');

const migrateData = async () => {
  try {
    await connectDB();
    
    // Users migratsiya
    const usersData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/users.json'), 'utf8'));
    for (const user of usersData) {
      await User.create(user);
    }
    console.log(`✅ ${usersData.length} users migrated`);
    
    // Orders migratsiya
    const ordersData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/orders.json'), 'utf8'));
    for (const order of ordersData) {
      await Order.create(order);
    }
    console.log(`✅ ${ordersData.length} orders migrated`);
    
    // News migratsiya
    const newsData = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/news.json'), 'utf8'));
    for (const news of newsData) {
      await News.create(news);
    }
    console.log(`✅ ${newsData.length} news migrated`);
    
    console.log('🎉 All data migrated successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
};

migrateData();