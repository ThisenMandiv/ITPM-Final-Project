import Review from '../models/Review.model.js';

/**
 * Calculate seller badge based on all their product reviews
 * Returns: { stars: 1-5, totalReviews: number, averageRating: number }
 */
export const calculateSellerBadge = async (sellerId) => {
  try {
    // Get all active reviews for this seller
    const reviews = await Review.find({
      sellerId,
      status: 'active'
    });

    if (reviews.length === 0) {
      return {
        stars: 0,
        totalReviews: 0,
        averageRating: 0,
        badge: 'New Seller'
      };
    }

    // Calculate average rating
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;

    // Round to nearest integer for star badge (1-5)
    const stars = Math.round(averageRating);

    // Badge labels based on stars
    const badgeLabels = {
      1: '⭐ Basic Seller',
      2: '⭐⭐ Developing Seller',
      3: '⭐⭐⭐ Good Seller',
      4: '⭐⭐⭐⭐ Trusted Seller',
      5: '⭐⭐⭐⭐⭐ Premium Seller'
    };

    return {
      stars,
      totalReviews: reviews.length,
      averageRating: parseFloat(averageRating.toFixed(1)),
      badge: badgeLabels[stars] || 'New Seller'
    };
  } catch (error) {
    console.error('Error calculating seller badge:', error);
    return {
      stars: 0,
      totalReviews: 0,
      averageRating: 0,
      badge: 'New Seller'
    };
  }
};

/**
 * Get top-rated sellers
 */
export const getTopSellers = async (limit = 10) => {
  try {
    const sellers = await Review.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: '$sellerId',
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 }
        }
      },
      { $sort: { averageRating: -1, totalReviews: -1 } },
      { $limit: limit },
      {
        $project: {
          sellerId: '$_id',
          averageRating: { $round: ['$averageRating', 1] },
          totalReviews: 1,
          stars: { $round: ['$averageRating', 0] }
        }
      }
    ]);

    return sellers;
  } catch (error) {
    console.error('Error getting top sellers:', error);
    return [];
  }
};
