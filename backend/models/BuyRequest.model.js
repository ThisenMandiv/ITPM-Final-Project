import mongoose from 'mongoose';

const BuyRequestSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    sellerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    buyerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    buyerName: { type: String, required: true, trim: true },
    studentId: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    dayType: { type: String, enum: ['Weekday', 'Weekend'], default: 'Weekday' },
    contactNumber: { type: String, required: true, trim: true },
    requestedQuantity: { type: Number, required: true, min: 1 },
    reason: { type: String, required: true, trim: true },
    preferredPickupTime: { type: String, default: '' },
    preferredPickupLocation: { type: String, default: '' },
    paymentMethod: { type: String, default: 'Cash' },
    readBySeller: { type: Boolean, default: false },
    paymentDone: { type: Boolean, default: false },
    handoverDone: { type: Boolean, default: false },
    rejected: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.BuyRequest || mongoose.model('BuyRequest', BuyRequestSchema);
