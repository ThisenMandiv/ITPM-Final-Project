import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import User from './models/user.model.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '.env') });

const MONGO_URI = process.env.MONGO_URI;

async function fixThisenaRole() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB Connected to:', mongoose.connection.name);

    const email = 'thisena@gmail.com';
    
    // Find and update the user
    const user = await User.findOne({ email });
    
    if (!user) {
      console.log('❌ User not found:', email);
      await mongoose.disconnect();
      process.exit(1);
    }
    
    console.log('Current user data:');
    console.log('  Email:', user.email);
    console.log('  Name:', user.name);
    console.log('  Role:', user.role);
    
    // Update to superadmin
    user.role = 'superadmin';
    await user.save();
    
    console.log('\n✅ User role updated to superadmin');
    
    // Verify
    const updated = await User.findOne({ email });
    console.log('\nUpdated user data:');
    console.log('  Email:', updated.email);
    console.log('  Name:', updated.name);
    console.log('  Role:', updated.role);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

fixThisenaRole();
