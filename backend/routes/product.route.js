import express from 'express';
import {
    getProduct,
    getProductsByUser,
    addProduct,
    updateProduct,
    deleteProduct,
    approveProduct,
    rejectProduct,
    getPendingProducts,
    addReview,
    getReviews,
    getReview,
    updateReview,
    deleteReview,
    getProductWithSellerBadge
} from '../controllers/product.controller.js';
import { protect, protectOptional, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Get all Products - optional auth (admins see all, users see only approved)
router.get('/', protectOptional, getProduct);

// Get pending products (admin only)
router.get('/pending', protect, admin, getPendingProducts);

// Get products by user ID
router.get('/user/:userId', getProductsByUser);

// Get single product with seller badge
router.get('/:id/with-badge', getProductWithSellerBadge);

// Add a new Product
router.post('/', addProduct);

// Approve a product (admin only)
router.put('/:id/approve', protect, admin, approveProduct);

// Reject a product (admin only)
router.put('/:id/reject', protect, admin, rejectProduct);

// Update a Product by ID
router.put('/:id', updateProduct);

// Delete a Product by ID
router.delete('/:id', deleteProduct);

// Add a review to a product
router.post('/:id/reviews', addReview);

// Get reviews for a product
router.get('/:id/reviews', getReviews);

// Get a single review for a product
router.get('/:productId/reviews/:reviewId', getReview);

// Update a review
router.put('/:productId/reviews/:reviewId', updateReview);

// Delete a review
router.delete('/:productId/reviews/:reviewId', deleteReview);

export default router;