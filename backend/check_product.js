import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const ProductSchema = new mongoose.Schema({
  ProductName: String,
  ownerId: mongoose.Schema.Types.ObjectId,
  userId: mongoose.Schema.Types.ObjectId, // Check if this exists too
}, { strict: false });

const Product = mongoose.models.Product || mongoose.model('Product', ProductSchema);

async function check() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/campusmart');
  const p = await Product.findOne();
  console.log('Product keys:', Object.keys(p.toObject()));
  console.log('Sample Product:', p);
  process.exit();
}
check();
