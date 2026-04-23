import { useState, useEffect } from 'react';
import { FaStar, FaUser, FaPhone, FaEnvelope } from 'react-icons/fa';
import { getSellerBadge } from '../api/reviews';

const SellerBadge = ({ sellerId, seller, showDetails = true }) => {
  const [badgeInfo, setBadgeInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBadge = async () => {
      if (!sellerId) return;
      
      try {
        setLoading(true);
        const data = await getSellerBadge(sellerId);
        setBadgeInfo(data);
      } catch (error) {
        console.error('Failed to fetch seller badge:', error);
        // Set default badge if error
        setBadgeInfo({
          stars: 0,
          totalReviews: 0,
          averageRating: 0,
          badge: 'New Seller'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchBadge();
  }, [sellerId]);

  // Render star display
  const renderStars = (count, size = 20) => {
    return Array(5).fill(0).map((_, i) => (
      <FaStar
        key={i}
        size={size}
        className={i < count ? "text-yellow-400" : "text-gray-300"}
      />
    ));
  };

  // Get badge color based on stars
  const getBadgeColor = (stars) => {
    switch (stars) {
      case 5: return 'bg-purple-100 text-purple-800 border-purple-300';
      case 4: return 'bg-green-100 text-green-800 border-green-300';
      case 3: return 'bg-blue-100 text-blue-800 border-blue-300';
      case 2: return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 1: return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  // Get badge label
  const getBadgeLabel = (stars) => {
    switch (stars) {
      case 5: return 'Premium Seller';
      case 4: return 'Trusted Seller';
      case 3: return 'Good Seller';
      case 2: return 'Developing Seller';
      case 1: return 'Basic Seller';
      default: return 'New Seller';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 animate-pulse">
        <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
        <div className="space-y-2">
          <div className="w-24 h-4 bg-gray-200 rounded"></div>
          <div className="w-16 h-3 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex items-start gap-4">
        {/* Seller Avatar */}
        <div className="flex-shrink-0">
          {seller?.profilePicture ? (
            <img
              src={seller.profilePicture}
              alt={seller.name}
              className="w-16 h-16 rounded-full object-cover border-2 border-gray-200"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center border-2 border-gray-200">
              <FaUser className="w-8 h-8 text-blue-600" />
            </div>
          )}
        </div>

        {/* Seller Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-lg font-semibold text-gray-900">
              {seller?.name || 'Unknown Seller'}
            </h3>
            
            {/* Badge */}
            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getBadgeColor(badgeInfo?.stars || 0)}`}>
              {badgeInfo?.badge || 'New Seller'}
            </span>
          </div>

          {/* Star Rating */}
          <div className="flex items-center gap-2 mt-1">
            <div className="flex">
              {renderStars(badgeInfo?.stars || 0, 16)}
            </div>
            <span className="text-sm text-gray-600">
              {badgeInfo?.averageRating > 0 ? (
                <>
                  <span className="font-semibold">{badgeInfo.averageRating}</span>
                  <span className="text-gray-400"> / 5</span>
                </>
              ) : (
                'No ratings yet'
              )}
            </span>
          </div>

          {/* Total Reviews */}
          {badgeInfo?.totalReviews > 0 && (
            <p className="text-sm text-gray-500 mt-1">
              Based on {badgeInfo.totalReviews} review{badgeInfo.totalReviews !== 1 ? 's' : ''}
            </p>
          )}

          {/* Contact Info */}
          {showDetails && seller && (
            <div className="mt-3 space-y-1">
              {seller.email && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <FaEnvelope className="text-gray-400" size={14} />
                  <span>{seller.email}</span>
                </div>
              )}
              {seller.phone && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <FaPhone className="text-gray-400" size={14} />
                  <span>{seller.phone}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Trust Indicator */}
      {badgeInfo?.stars >= 4 && (
        <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
          <div className="flex items-center gap-2">
            <FaStar className="text-green-600" />
            <span className="text-sm font-medium text-green-800">
              Highly Rated Seller
            </span>
          </div>
          <p className="text-xs text-green-700 mt-1">
            This seller has consistently received positive feedback from buyers.
          </p>
        </div>
      )}
    </div>
  );
};

export default SellerBadge;
