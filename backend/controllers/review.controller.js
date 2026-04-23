import Review from '../models/Review.model.js';
import Product from '../models/Product.model.js';
import { calculateSellerBadge } from '../services/sellerBadge.service.js';

// Create a new review
export const createReview = async (req, res) => {
  try {
    const { productId, rating, comment } = req.body;
    const reviewerId = req.user.id; // From auth middleware

    // Get product to find seller
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if user already reviewed this product
    const existingReview = await Review.findOne({
      productId,
      reviewerId,
      status: { $ne: 'deleted' }
    });

    if (existingReview) {
      return res.status(400).json({ message: 'You have already reviewed this product' });
    }

    // Create review
    const review = new Review({
      productId,
      reviewerId,
      sellerId: product.ownerId,
      rating,
      comment
    });

    await review.save();

    // Calculate updated seller badge
    const sellerBadge = await calculateSellerBadge(product.ownerId);

    res.status(201).json({
      message: 'Review created successfully',
      review,
      sellerBadge
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get reviews for a product
export const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;

    const reviews = await Review.find({
      productId,
      status: 'active'
    })
      .populate('reviewerId', 'name profilePicture')
      .sort({ createdAt: -1 });

    // Calculate average rating
    const avgRating = reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    res.json({
      reviews,
      totalReviews: reviews.length,
      averageRating: parseFloat(avgRating.toFixed(1))
    });
  } catch (error) {
    console.error('Get product reviews error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get reviews written by a specific reviewer
export const getReviewerReviews = async (req, res) => {
  try {
    const reviewerId = req.user.id; // From auth middleware

    const reviews = await Review.find({
      reviewerId,
      status: { $ne: 'deleted' }
    })
      .populate('productId', 'ProductName image _id')
      .populate('sellerId', 'name _id')
      .sort({ createdAt: -1 });

    res.json({
      reviews,
      totalReviews: reviews.length
    });
  } catch (error) {
    console.error('Get reviewer reviews error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get seller badge info
export const getSellerBadge = async (req, res) => {
  try {
    const { sellerId } = req.params;

    const badgeInfo = await calculateSellerBadge(sellerId);

    res.json(badgeInfo);
  } catch (error) {
    console.error('Get seller badge error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Update a review
export const updateReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, comment } = req.body;
    const userId = req.user.id;

    const review = await Review.findOne({
      _id: reviewId,
      reviewerId: userId
    });

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    review.rating = rating || review.rating;
    review.comment = comment || review.comment;
    await review.save();

    // Recalculate seller badge
    const sellerBadge = await calculateSellerBadge(review.sellerId);

    res.json({
      message: 'Review updated successfully',
      review,
      sellerBadge
    });
  } catch (error) {
    console.error('Update review error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Delete a review (soft delete)
export const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user.id;

    const review = await Review.findOne({
      _id: reviewId,
      reviewerId: userId
    });

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    review.status = 'deleted';
    await review.save();

    // Recalculate seller badge
    const sellerBadge = await calculateSellerBadge(review.sellerId);

    res.json({
      message: 'Review deleted successfully',
      sellerBadge
    });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get all reviews for admin
export const getAllReviews = async (req, res) => {
  try {
    const { status = 'active' } = req.query;

    const reviews = await Review.find({ status })
      .populate('reviewerId', 'name email')
      .populate('sellerId', 'name email')
      .populate('productId', 'ProductName')
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    console.error('Get all reviews error:', error);
    res.status(500).json({ message: error.message });
  }
};

// Admin: Update review status (flag/unflag)
export const updateReviewStatus = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { status } = req.body;

    const review = await Review.findByIdAndUpdate(
      reviewId,
      { status },
      { new: true }
    );

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Recalculate seller badge
    const sellerBadge = await calculateSellerBadge(review.sellerId);

    res.json({
      message: 'Review status updated',
      review,
      sellerBadge
    });
  } catch (error) {
    console.error('Update review status error:', error);
    res.status(500).json({ message: error.message });
  }
};
