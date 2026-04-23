import { useState, useEffect } from 'react';
import { getAllReviews, updateReviewStatus, deleteReview } from '../api/reviews';

const AdminReview = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRating, setFilterRating] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedReview, setSelectedReview] = useState(null);
  const [stats, setStats] = useState({ total: 0, avgRating: 0, fiveStar: 0, oneStar: 0 });

  // Fetch reviews from backend API
  const fetchReviews = async () => {
    setLoading(true);
    try {
      const data = await getAllReviews(filterStatus !== 'all' ? filterStatus : 'active');
      
      // Transform backend data to match component structure
      const formattedReviews = data.map(review => ({
        _id: review._id,
        user: {
          name: review.reviewerId?.name || 'Unknown User',
          email: review.reviewerId?.email || ''
        },
        sellerName: review.sellerId?.name || 'Unknown Seller',
        targetType: 'product',
        targetName: review.productId?.ProductName || 'Unknown Product',
        rating: review.rating,
        comment: review.comment,
        createdAt: review.createdAt,
        status: review.status
      }));
      
      setReviews(formattedReviews);
      
      // Calculate stats
      const total = formattedReviews.length;
      const avgRating = total > 0 ? (formattedReviews.reduce((acc, r) => acc + r.rating, 0) / total).toFixed(1) : 0;
      const fiveStar = formattedReviews.filter(r => r.rating === 5).length;
      const oneStar = formattedReviews.filter(r => r.rating === 1).length;
      setStats({ total, avgRating, fiveStar, oneStar });
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
      // Fallback to empty state
      setReviews([]);
      setStats({ total: 0, avgRating: 0, fiveStar: 0, oneStar: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [filterStatus]);

  const handleDeleteReview = async (id) => {
    if (!confirm('Are you sure you want to delete this review?')) return;
    try {
      await deleteReview(id);
      setReviews(reviews.filter(r => r._id !== id));
      alert('Review deleted successfully');
    } catch (error) {
      console.error('Failed to delete review:', error);
      alert('Failed to delete review');
    }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      const newStatus = currentStatus === 'active' ? 'flagged' : 'active';
      await updateReviewStatus(id, newStatus);
      setReviews(reviews.map(r => r._id === id ? { ...r, status: newStatus } : r));
    } catch (error) {
      console.error('Failed to update review status:', error);
      alert('Failed to update review status');
    }
  };

  // Filter reviews
  const filteredReviews = reviews.filter(review => {
    const matchesSearch = 
      review.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.targetName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.comment?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRating = filterRating === 'all' || review.rating === parseInt(filterRating);
    const matchesType = filterType === 'all' || review.targetType === filterType;
    const matchesStatus = filterStatus === 'all' || review.status === filterStatus;
    
    return matchesSearch && matchesRating && matchesType && matchesStatus;
  });

  const getTypeIcon = (type) => {
    switch (type) {
      case 'product': return '📦';
      case 'event': return '📅';
      case 'sports': return '🏆';
      default: return '📦';
    }
  };

  const renderStars = (rating) => {
    return '★'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">⭐ Review Management</h1>
          <p className="text-gray-600 mt-2">Monitor, moderate, and manage all user reviews across the platform</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
            <div className="text-sm text-gray-500">Total Reviews</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-yellow-600">{stats.avgRating}</div>
            <div className="text-sm text-gray-500">Average Rating</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-green-600">{stats.fiveStar}</div>
            <div className="text-sm text-gray-500">5-Star Reviews</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-2xl font-bold text-red-600">{stats.oneStar}</div>
            <div className="text-sm text-gray-500">1-Star Reviews</div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <input
                type="text"
                placeholder="🔍 Search by user, item name, or comment..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={filterRating}
                onChange={(e) => setFilterRating(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors bg-white"
              >
                <option value="all">All Ratings</option>
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors bg-white"
              >
                <option value="all">All Types</option>
                <option value="product">Products</option>
                <option value="event">Events</option>
                <option value="sports">Sports</option>
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors bg-white"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="flagged">Flagged</option>
              </select>
              {searchTerm && (
                <button
                  onClick={() => { setSearchTerm(''); setFilterRating('all'); setFilterType('all'); setFilterStatus('all'); }}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Reviews Table */}
        {loading ? (
          <div className="text-center py-12">Loading reviews...</div>
        ) : filteredReviews.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-gray-500">No reviews found matching your criteria</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            {searchTerm && (
              <div className="px-4 py-2 bg-blue-50 text-blue-700 text-sm">
                Showing {filteredReviews.length} of {reviews.length} reviews
              </div>
            )}
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Reviewer</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Product</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Seller</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Rating</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Comment</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredReviews.map(review => (
                  <tr key={review._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div>
                        <div className="font-medium text-gray-900">{review.user.name}</div>
                        <div className="text-xs text-gray-500">{review.user.email}</div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <div className="font-medium text-gray-900">{review.targetName}</div>
                        <div className="text-xs text-gray-500">Product</div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{review.sellerName}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-yellow-500">{renderStars(review.rating)}</span>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <p className="text-sm text-gray-600 truncate" title={review.comment}>
                        {review.comment}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggleStatus(review._id, review.status)}
                        className={`px-2 py-1 text-xs rounded-full transition ${
                          review.status === 'active'
                            ? 'bg-green-100 text-green-800 hover:bg-green-200'
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                        }`}
                      >
                        {review.status === 'active' ? '✓ Active' : '⚠ Flagged'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setSelectedReview(review)}
                          className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleDeleteReview(review._id)}
                          className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Review Detail Modal */}
        {selectedReview && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-6 max-w-lg w-full">
              <h3 className="text-xl font-bold mb-4">Review Details</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Reviewer</label>
                  <p className="font-medium">{selectedReview.user.name} ({selectedReview.user.email})</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Product</label>
                  <p className="font-medium">{selectedReview.targetName}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-500">Seller</label>
                  <p className="font-medium">{selectedReview.sellerName}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-500">Rating</label>
                  <div className="flex items-center gap-1">
                    <span className="text-yellow-500 text-xl">{renderStars(selectedReview.rating)}</span>
                    <span className="ml-1 font-medium">{selectedReview.rating}/5</span>
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-500">Comment</label>
                  <p className="text-gray-700 bg-gray-50 p-3 rounded-lg mt-1">{selectedReview.comment}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-500">Submitted</label>
                  <p>{new Date(selectedReview.createdAt).toLocaleString()}</p>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-500">Status</label>
                  <span className={`ml-2 px-2 py-1 text-xs rounded-full ${
                    selectedReview.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {selectedReview.status}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-6">
                <button
                  onClick={() => setSelectedReview(null)}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    handleToggleStatus(selectedReview._id, selectedReview.status);
                    setSelectedReview(null);
                  }}
                  className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600"
                >
                  {selectedReview.status === 'active' ? 'Flag Review' : 'Unflag Review'}
                </button>
                <button
                  onClick={() => {
                    handleDeleteReview(selectedReview._id);
                    setSelectedReview(null);
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminReview;
