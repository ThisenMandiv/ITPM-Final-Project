import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config({ path: './.env' });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/campusmart';

async function resetAdmin() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB Connected');

    const email = 'admin@gmail.com';
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Direct update to bypass any middleware
    const result = await mongoose.connection.db.collection('users').updateOne(
      { email: email },
      { 
        $set: { 
          password: hashedPassword,
          role: 'superadmin',
          name: 'Super Admin'
        }
      }
    );

    if (result.matchedCount === 0) {
      // Create if doesn't exist
      await mongoose.connection.db.collection('users').insertOne({
        email: email,
        password: hashedPassword,
        role: 'superadmin',
        name: 'Super Admin',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      console.log('✅ Admin user created');
    } else {
      console.log('✅ Admin user updated:', result.modifiedCount, 'field(s) modified');
    }

    // Verify the update
    const user = await mongoose.connection.db.collection('users').findOne({ email: email });
    console.log('\n📋 Current user data:');
    console.log('  Email:', user.email);
    console.log('  Name:', user.name);
    console.log('  Role:', user.role);
    console.log('  Has password:', !!user.password);

    // Test password match
    const testMatch = await bcrypt.compare('admin123', user.password);
    console.log('  Password test match:', testMatch);

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

resetAdmin();
