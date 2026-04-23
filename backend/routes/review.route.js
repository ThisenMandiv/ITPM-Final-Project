import express from 'express';
import {
  createReview,
  getProductReviews,
  getSellerBadge,
  updateReview,
  deleteReview,
  getAllReviews,
  updateReviewStatus,
  getReviewerReviews
} from '../controllers/review.controller.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.get('/product/:productId', getProductReviews);
router.get('/seller-badge/:sellerId', getSellerBadge);

// Protected routes (require authentication)
router.get('/reviewer/my-reviews', protect, getReviewerReviews);
router.post('/', protect, createReview);
router.put('/:reviewId', protect, updateReview);
router.delete('/:reviewId', protect, deleteReview);

// Admin routes
router.get('/admin/all', protect, getAllReviews);
router.patch('/admin/:reviewId/status', protect, updateReviewStatus);

export default router;
