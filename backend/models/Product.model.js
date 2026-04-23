import mongoose from 'mongoose';

const ProductSchema = new mongoose.Schema({
  ProductName: { type: String, required: true },
  ProductType: { type: String, required: true },
  Price: { type: Number, required: true },
  Description: { type: String, required: true },
  image: { type: String },
  Quantity: { type: Number, required: true },
  status: { type: String, enum: ['Available', 'Reserved', 'Sold'], default: 'Available' },
  approval_status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdDate: { type: Date, default: Date.now },
  Contact: { type: String, required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reviews: [{
    reviewId: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
    userId: { type: String, required: true },
    userName: { type: String },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

export default mongoose.models.Product || mongoose.model('Product', ProductSchema);