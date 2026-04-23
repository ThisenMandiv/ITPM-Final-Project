import { useState, useEffect } from 'react';
import { FaStar, FaUser, FaTrash, FaEdit } from 'react-icons/fa';
import { getProductReviews, createReview, deleteReview, updateReview } from '../api/reviews';
import { useUserStore } from '../store/userStore';

const ReviewSection = ({ productId, sellerId, onReviewChange }) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const { user } = useUserStore();

  useEffect(() => {
    fetchReviews();
  }, [productId]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const data = await getProductReviews(productId);
      setReviews(data.reviews);
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      alert('Please login to leave a review');
      return;
    }

    setIsSubmitting(true);
    try {
      await createReview(productId, newReview.rating, newReview.comment);
      setNewReview({ rating: 5, comment: '' });
      fetchReviews();
      if (onReviewChange) onReviewChange();
      alert('Review submitted successfully!');
    } catch (error) {
      console.error('Failed to submit review:', error);
      alert(error.response?.data?.message || 'Failed to submit review');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!confirm('Are you sure you want to delete this review?')) return;
    
    try {
      await deleteReview(reviewId);
      fetchReviews();
      if (onReviewChange) onReviewChange();
      alert('Review deleted successfully');
    } catch (error) {
      console.error('Failed to delete review:', error);
      alert('Failed to delete review');
    }
  };

  const handleUpdateReview = async (reviewId) => {
    try {
      await updateReview(reviewId, editingReview.rating, editingReview.comment);
      setEditingReview(null);
      fetchReviews();
      if (onReviewChange) onReviewChange();
      alert('Review updated successfully');
    } catch (error) {
      console.error('Failed to update review:', error);
      alert('Failed to update review');
    }
  };

  const renderStars = (rating, interactive = false, onRatingChange = null) => {
    return Array(5).fill(0).map((_, i) => (
      <button
        key={i}
        type="button"
        disabled={!interactive}
        onClick={() => interactive && onRatingChange(i + 1)}
        className={`${interactive ? 'hover:scale-110 transition-transform cursor-pointer' : 'cursor-default'}`}
      >
        <FaStar
          size={interactive ? 32 : 20}
          className={i < rating ? "text-yellow-400" : "text-gray-300"}
        />
      </button>
    ));
  };

  const getRatingDistribution = () => {
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => distribution[r.rating]++);
    return distribution;
  };

  if (loading) {
    return <div className="text-center py-8">Loading reviews...</div>;
  }

  const hasReviewed = reviews.some(r => r.reviewerId._id === user?._id);

  return (
    <div className="mt-8">
      <h3 className="text-xl font-bold mb-4">Customer Reviews</h3>

      {/* Rating Summary */}
      {reviews.length > 0 && (
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-4xl font-bold text-gray-800">
                {(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)}
              </div>
              <div className="text-sm text-gray-500">
                out of 5
              </div>
            </div>
            <div className="flex-1">
              <div className="flex mb-2">
                {renderStars(Math.round(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length))}
              </div>
              <p className="text-sm text-gray-600">
                Based on {reviews.length} review{reviews.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Rating Distribution */}
          <div className="mt-4 space-y-1">
            {Object.entries(getRatingDistribution())
              .sort(([a], [b]) => b - a)
              .map(([rating, count]) => (
                <div key={rating} className="flex items-center gap-2">
                  <span className="text-sm w-8">{rating}★</span>
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-yellow-400 h-2 rounded-full"
                      style={{ width: reviews.length > 0 ? `${(count / reviews.length) * 100}%` : '0%' }}
                    />
                  </div>
                  <span className="text-sm text-gray-500 w-8">{count}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Write Review Form */}
      {user && !hasReviewed && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <h4 className="font-semibold mb-3">Write a Review</h4>
          <form onSubmit={handleSubmitReview}>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Your Rating</label>
              <div className="flex gap-1">
                {renderStars(newReview.rating, true, (rating) => 
                  setNewReview({ ...newReview, rating })
                )}
              </div>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Your Review</label>
              <textarea
                value={newReview.comment}
                onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={4}
                placeholder="Share your experience with this product..."
                required
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <p className="text-gray-500 text-center py-8">
            No reviews yet. Be the first to review this product!
          </p>
        ) : (
          reviews.map((review) => (
            <div key={review._id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              {editingReview?._id === review._id ? (
                // Edit Mode
                <div>
                  <div className="flex gap-1 mb-3">
                    {renderStars(editingReview.rating, true, (rating) => 
                      setEditingReview({ ...editingReview, rating })
                    )}
                  </div>
                  <textarea
                    value={editingReview.comment}
                    onChange={(e) => setEditingReview({ ...editingReview, comment: e.target.value })}
                    className="w-full px-3 py-2 border rounded-lg mb-3"
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUpdateReview(review._id)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingReview(null)}
                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                // Display Mode
                <>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {review.reviewerId.profilePicture ? (
                        <img
                          src={review.reviewerId.profilePicture}
                          alt={review.reviewerId.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                          <FaUser className="text-gray-500" />
                        </div>
                      )}
                      <div>
                        <p className="font-medium">{review.reviewerId.name}</p>
                        <div className="flex items-center gap-1">
                          {renderStars(review.rating)}
                        </div>
                      </div>
                    </div>
                    <span className="text-sm text-gray-500">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-3 text-gray-700">{review.comment}</p>
                  
                  {/* User Actions */}
                  {user && review.reviewerId._id === user._id && (
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => setEditingReview(review)}
                        className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
                      >
                        <FaEdit /> Edit
                      </button>
                      <button
                        onClick={() => handleDeleteReview(review._id)}
                        className="flex items-center gap-1 text-sm text-red-600 hover:text-red-800"
                      >
                        <FaTrash /> Delete
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ReviewSection;
