const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();
const connectDB = require('../config/database');
const User = require('../models/User');

const createAdmin = async () => {
  try {
    await connectDB();
    
    // Admin mavjudligini tekshirish
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Admin already exists:', existingAdmin.email);
      process.exit(0);
    }
    
    // Admin yaratish
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const admin = await User.create({
      id: 1,
      name: 'Admin User',
      email: 'admin@yukchi.uz',
      phone: '+998901234567',
      password: hashedPassword,
      role: 'admin',
      createdAt: new Date()
    });
    
    console.log('✅ Admin created successfully!');
    console.log('Email: admin@yukchi.uz');
    console.log('Password: admin123');
    process.exit(0);
  } catch (error) {
    console.error('Error creating admin:', error);
    process.exit(1);
  }
};

createAdmin();