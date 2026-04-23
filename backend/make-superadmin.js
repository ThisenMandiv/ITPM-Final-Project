import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/user.model.js';
import bcrypt from 'bcryptjs';

dotenv.config({ path: './.env' });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/campusmart';

async function makeSuperAdmin() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB Connected');

    const email = 'Admin@gmail.com';
    // Try exact match first, then case-insensitive
    let user = await User.findOne({ email: email });
    if (!user) {
      user = await User.findOne({ email: email.toLowerCase() });
    }
    if (!user) {
      user = await User.findOne({ email: { $regex: new RegExp('^' + email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') } });
    }

    if (!user) {
      console.log('⚠️ User not found:', email);
      console.log('📝 Creating new superadmin user...');
      
      const hashedPassword = await bcrypt.hash('admin123', 10);
      user = new User({
        name: 'Super Admin',
        email: email.toLowerCase(),
        password: hashedPassword,
        role: 'superadmin',
        isActive: true
      });
      await user.save();
      
      console.log('✅ Superadmin user created:');
    } else {
      console.log('🔧 Updating existing user...');
      const hashedPassword = await bcrypt.hash('admin123', 10);
      user.password = hashedPassword;
      user.role = 'superadmin';
      await user.save();
      console.log('✅ User password reset and role updated to superadmin:');
    }
    
    console.log('  Email:', user.email);
    console.log('  Name:', user.name);
    console.log('  Role:', user.role);
    console.log('  Password: admin123');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

makeSuperAdmin();
