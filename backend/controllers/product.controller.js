import Product from '../models/Product.model.js';
import mongoose from 'mongoose';
import { calculateSellerBadge } from '../services/sellerBadge.service.js';

// Get all Products
export const getProduct = async (req, res) => {
  try {
    // Check if user is admin (from auth middleware)
    const isAdmin = req.user && (req.user.role === 'admin' || req.user.role === 'superadmin');
    
    let products;
    if (isAdmin) {
      // Admin sees all products (pending, approved, rejected)
      products = await Product.find().populate('ownerId', 'name email').sort({ createdDate: -1 });
    } else {
      // Regular users only see approved products
      products = await Product.find({ approval_status: 'approved' }).populate('ownerId', 'name email');
    }
    
    res.json(products);
  } catch (error) {
    console.error("Get products error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Get products by user ID
export const getProductsByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const decodedUserId = decodeURIComponent(userId);

    if (!decodedUserId || !mongoose.Types.ObjectId.isValid(decodedUserId)) {
      return res.status(400).json({ message: 'Invalid user ID format' });
    }

    const objectId = new mongoose.Types.ObjectId(decodedUserId);

    const products = await Product.find({
      $or: [
        { ownerId: decodedUserId },
        { ownerId: objectId }
      ]
    }).populate('ownerId', 'name email');

    res.json(products);
  } catch (error) {
    console.error("Get user products error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Add a new product
export const addProduct = async (req, res) => {
  try {
    const { ProductName, ProductType, Price, Description, image, Quantity, Contact, ownerId, status } = req.body;

    // Validation
    if (!ProductName || !ProductType || !Price || !Description || !Quantity || !Contact || !ownerId) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided"
      });
    }

    const newProduct = new Product({
      ProductName,
      ProductType,
      Price,
      Description,
      image,
      Quantity,
      status: status || 'Available', // Product status selected by user
      approval_status: 'pending', // Default approval status is pending
      Contact,
      ownerId
    });

    await newProduct.save();
    
    res.status(201).json(newProduct);
  } catch (error) {
    console.error("Add product error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Update a Product by ID
export const updateProduct = async (req, res) => {
  try {
    // Ensure status field is set if not provided
    const updateData = {
      ...req.body,
      status: req.body.status || 'Available'
    };

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('ownerId', 'name email');

    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json(updatedProduct);
  } catch (error) {
    console.error("Update product error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Delete a Product by ID
export const deleteProduct = async (req, res) => {
  try {
    const deletedProduct = await Product.findByIdAndDelete(req.params.id);

    if (!deletedProduct) {
      return res.status(404).json({ 
        success: false,
        message: "Product not found" 
      });
    }

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Delete product error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Get pending products (admin only)
export const getPendingProducts = async (req, res) => {
  try {
    const products = await Product.find({ approval_status: 'pending' }).populate('ownerId', 'name email').sort({ createdDate: -1 });
    res.json(products);
  } catch (error) {
    console.error("Get pending products error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Approve a product (admin only)
export const approveProduct = async (req, res) => {
  try {
    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      { approval_status: 'approved' },
      { new: true, runValidators: true }
    ).populate('ownerId', 'name email');

    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json(updatedProduct);
  } catch (error) {
    console.error("Approve product error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Reject a product (admin only)
export const rejectProduct = async (req, res) => {
  try {
    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      { approval_status: 'rejected' },
      { new: true, runValidators: true }
    ).populate('ownerId', 'name email');

    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json(updatedProduct);
  } catch (error) {
    console.error("Reject product error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Add a review to a product
export const addReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, rating, comment } = req.body;

    console.log('Adding review to product', id, { userId, rating, comment });

    if (!userId || !rating || !comment) {
      return res.status(400).json({ message: "User ID, rating, and comment are required" });
    }

    const User = mongoose.model('User');
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    product.reviews.push({
      userId,
      userName: user.name,
      rating,
      comment
    });
    await product.save();

    const review = product.reviews[product.reviews.length - 1];
    res.status(201).json({ message: "Review added successfully", review });
  } catch (error) {
    console.error("Add review error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Get reviews for a product
export const getReviews = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id).select('reviews');
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json(product.reviews);
  } catch (error) {
    console.error("Get reviews error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Get a single review for a product
export const getReview = async (req, res) => {
  try {
    const { productId, reviewId } = req.params;

    const product = await Product.findById(productId).select('reviews');
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const review = product.reviews.find(
      (r) => String(r.reviewId) === String(reviewId) || String(r._id) === String(reviewId)
    );

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    res.json(review);
  } catch (error) {
    console.error("Get review error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Update a review
export const updateReview = async (req, res) => {
  try {
    const { productId, reviewId } = req.params;
    const { rating, comment } = req.body;

    if (!rating || !comment) {
      return res.status(400).json({ message: "Rating and comment are required" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const review = product.reviews.find(
      (r) => String(r.reviewId) === String(reviewId) || String(r._id) === String(reviewId)
    );
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    // Check if user owns the review
    if (review.userId !== req.body.userId) {
      return res.status(403).json({ message: "Not authorized" });
    }

    review.rating = rating;
    review.comment = comment;
    await product.save();

    res.json({ message: "Review updated successfully", review });
  } catch (error) {
    console.error("Update review error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Delete a review
export const deleteReview = async (req, res) => {
  try {
    const { productId, reviewId } = req.params;
    console.log('Attempting delete review', { productId, reviewId, body: req.body });

    const { userId } = req.body;
    if (!userId) {
      // Allow taking userId from query string if DELETE body omitted
      var uid = req.query.userId || req.body.userId;
      if(!uid) return res.status(400).json({ message: "userId is required" });
    } else {
      var uid = userId;
    }

    const product = await Product.findById(productId);
    if (!product) {
      console.log('Delete review: product not found');
      return res.status(404).json({ message: "Product not found" });
    }

    const review = product.reviews.find(
      (r) => String(r.reviewId) === String(reviewId) || String(r._id) === String(reviewId)
    );

    if (!review) {
      console.log('Delete review: review not found');
      return res.status(404).json({ message: "Review not found" });
    }

    console.log('Delete review found', { reviewId: review._id, matchedReviewId: review.reviewId, userId: review.userId });

    // Check if user owns the review
    if (review.userId !== uid) {
      console.log('Delete review: not authorized', { reviewUserId: review.userId, requestUserId: uid });
      return res.status(403).json({ message: "Not authorized" });
    }

    // Remove review from product review array and save
    product.reviews = product.reviews.filter(r => String(r._id) !== String(review._id) && String(r.reviewId) !== String(review.reviewId));
    await product.save();

    res.json({ message: "Review deleted successfully" });
  } catch (error) {
    console.error("Delete review error:", error);
    res.status(500).json({ message: error.message });
  }
};

// Get a single product with seller badge info
export const getProductWithSellerBadge = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id)
      .populate('ownerId', 'name email phone bio profilePicture');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Calculate seller badge
    const sellerBadge = await calculateSellerBadge(product.ownerId._id);

    res.json({
      product,
      seller: {
        ...product.ownerId.toObject(),
        badge: sellerBadge
      }
    });
  } catch (error) {
    console.error('Get product with badge error:', error);
    res.status(500).json({ message: error.message });
  }
};

export {
  getProduct as default
};