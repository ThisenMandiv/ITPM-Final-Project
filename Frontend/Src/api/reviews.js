import axios from 'axios';
import { useUserStore } from '../store/userStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true
});

// Add interceptor to include token in all requests
api.interceptors.request.use((config) => {
  const token = useUserStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Create a new review for a product
export const createReview = async (productId, rating, comment) => {
  const response = await api.post('/reviews', {
    productId,
    rating,
    comment
  });
  return response.data;
};

// Get all reviews for a product
export const getProductReviews = async (productId) => {
  const response = await api.get(`/reviews/product/${productId}`);
  return response.data;
};

// Get reviews written by current user
export const getReviewerReviews = async () => {
  const response = await api.get(`/reviews/reviewer/my-reviews`);
  return response.data;
};

// Get seller badge info
export const getSellerBadge = async (sellerId) => {
  const response = await api.get(`/reviews/seller-badge/${sellerId}`);
  return response.data;
};

// Update a review
export const updateReview = async (reviewId, rating, comment) => {
  const response = await api.put(`/reviews/${reviewId}`, {
    rating,
    comment
  });
  return response.data;
};

// Delete a review
export const deleteReview = async (reviewId) => {
  const response = await api.delete(`/reviews/${reviewId}`);
  return response.data;
};

// Get product with seller badge
export const getProductWithSellerBadge = async (productId) => {
  const response = await api.get(`/products/${productId}/with-badge`);
  return response.data;
};

// Admin: Get all reviews
export const getAllReviews = async (status = 'active') => {
  const response = await api.get(`/reviews/admin/all?status=${status}`);
  return response.data;
};

// Admin: Update review status
export const updateReviewStatus = async (reviewId, status) => {
  const response = await api.patch(`/reviews/admin/${reviewId}/status`, { status });
  return response.data;
};
