import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  // The product being reviewed
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  // The user who wrote the review (buyer)
  reviewerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // The seller (owner of the product)
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Rating: 1-5 stars
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  // Review comment
  comment: {
    type: String,
    required: true,
    trim: true
  },
  // Review status
  status: {
    type: String,
    enum: ['active', 'flagged', 'deleted'],
    default: 'active'
  }
}, {
  timestamps: true
});

// Index for efficient seller rating calculations
reviewSchema.index({ sellerId: 1, status: 1 });
reviewSchema.index({ productId: 1, status: 1 });

const Review = mongoose.model('Review', reviewSchema);
export default Review;
