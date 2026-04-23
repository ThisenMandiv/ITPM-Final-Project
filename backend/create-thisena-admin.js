import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config({ path: './.env' });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/campusmart';
console.log('Using MONGO_URI:', MONGO_URI ? 'Loaded from .env' : 'Using fallback');

async function createThisenaAdmin() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB Connected');

    const email = 'thisena@gmail.com';
    const password = '12345678';
    const hashedPassword = await bcrypt.hash(password, 10);

    // Direct update/create to bypass any middleware
    let user = await mongoose.connection.db.collection('users').findOne({ email: email });

    if (!user) {
      // Create new admin user
      await mongoose.connection.db.collection('users').insertOne({
        email: email,
        password: hashedPassword,
        role: 'superadmin',
        name: 'Thisena Admin',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      console.log('✅ New admin user created:');
    } else {
      // Update existing user
      await mongoose.connection.db.collection('users').updateOne(
        { email: email },
        { 
          $set: { 
            password: hashedPassword,
            role: 'superadmin',
            name: 'Thisena Admin'
          }
        }
      );
      console.log('✅ Existing user updated to admin:');
    }

    // Verify the user
    const updatedUser = await mongoose.connection.db.collection('users').findOne({ email: email });
    console.log('\n📋 Admin user data:');
    console.log('  Email:', updatedUser.email);
    console.log('  Name:', updatedUser.name);
    console.log('  Role:', updatedUser.role);
    console.log('  Password:', password);

    // Test password match
    const testMatch = await bcrypt.compare(password, updatedUser.password);
    console.log('  Password test match:', testMatch);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

createThisenaAdmin();
