import { useState, useEffect, useMemo } from 'react';
import { FaArrowLeft, FaBox, FaComments, FaStore, FaUser, FaPhone, FaEnvelope } from 'react-icons/fa';
import Navigation from '../components/Navigation';
import SellerChat from '../components/SellerChat';
import { useProductStore } from '../store/productStore';
import { useUserStore } from '../store/userStore';
import axios from 'axios';
import SellerBadge from '../components/SellerBadge';
import ReviewSection from '../components/ReviewSection';
import { getProductWithSellerBadge } from '../api/reviews';

const API_URL = import.meta.env.MODE === 'development'
  ? 'http://localhost:5001/api/products'
  : '/api/products';

const CHAT_API = import.meta.env.MODE === 'development'
  ? 'http://localhost:5001/api/chat'
  : '/api/chat';

const ProductDetail = ({ onNavigate, productId, returnCategory, returnSearch }) => {
  const { products, loading: productsLoading, fetchProducts } = useProductStore();
  const { userId, user } = useUserStore();
  const [reviews, setReviews] = useState([]);
  const [sellerChatOpen, setSellerChatOpen] = useState(false);
  const [chatPeerId, setChatPeerId] = useState(null);
  const [chatHeading, setChatHeading] = useState('Chat with seller');
  const [sellerThreads, setSellerThreads] = useState([]);
  const [productWithSeller, setProductWithSeller] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(true);

  const product = useMemo(
    () => products.find((p) => String(p._id) === String(productId)),
    [products, productId]
  );

  // Load product with seller badge
  useEffect(() => {
    const loadProductWithBadge = async () => {
      if (!productId) return;
      setLoadingProduct(true);
      try {
        const data = await getProductWithSellerBadge(productId);
        setProductWithSeller(data);
      } catch (error) {
        console.error('Failed to load product with badge:', error);
      } finally {
        setLoadingProduct(false);
      }
    };

    loadProductWithBadge();
  }, [productId]);

  useEffect(() => {
    if (!products.length) {
      fetchProducts();
    }
  }, [products.length, fetchProducts]);

  const getSellerId = (p) => {
    if (!p) return null;
    const oid = p.ownerId?._id || p.ownerId || p.userId?._id || p.userId;
    return oid ? String(oid) : null;
  };

  useEffect(() => {
    const sid = getSellerId(product);
    if (!userId || !product || String(userId) !== sid) return;
    // Load from backend so seller always sees threads even after refresh
    const loadSellerThreads = async () => {
      try {
        const { data } = await axios.get(`${CHAT_API}/product-threads`, {
          params: { productId, userId }
        });
        const threads = Array.isArray(data) ? data.map(t => ({
          peerUserId: t.peerUserId,
          buyerName: t.buyerName || `Buyer ${String(t.peerUserId).slice(-6)}`,
          lastMessage: t.lastMessage || 'No messages yet',
          unreadCount: 0
        })) : [];
        setSellerThreads(threads);
      } catch (e) {
        console.error('Failed to load seller threads:', e);
        setSellerThreads([]);
      }
    };
    loadSellerThreads();
  }, [userId, product, productId]);

  const sellerOwnerId = getSellerId(product);

  const goBack = () => {
    const params = {};
    if (returnCategory) params.category = returnCategory;
    if (returnSearch) params.search = returnSearch;
    onNavigate('products', params);
  };

  if (productsLoading && !products.length) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-24 w-24 border-t-4 border-b-4 border-blue-600" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <FaBox className="mx-auto text-6xl text-gray-300 mb-4" />
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Product not found</h1>
        <button
          type="button"
          onClick={goBack}
          className="mt-4 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 inline-flex items-center gap-2"
        >
          <FaArrowLeft /> Back to products
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button
          type="button"
          onClick={goBack}
          className="mb-6 flex items-center gap-2 text-green-700 font-semibold hover:text-green-800"
        >
          <FaArrowLeft /> Back to products
        </button>

        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="p-6 md:p-10">
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.ProductName}
                    className="w-full h-72 md:h-80 object-cover rounded-lg"
                  />
                ) : (
                  <div className="w-full h-72 md:h-80 bg-gray-100 rounded-lg flex items-center justify-center">
                    <FaBox className="text-6xl text-gray-300" />
                  </div>
                )}
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{product.ProductName}</h1>
                <p className="text-gray-600 mt-1">{product.ProductType}</p>
                <p className="text-4xl font-bold text-green-600 mt-4">₹{product.Price}</p>
                <div className="mt-6 space-y-4">
                  <div>
                    <p className="text-gray-500 text-sm">Description</p>
                    <p className="font-medium text-gray-800">{product.Description}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">Quantity</p>
                    <p className="font-semibold">{product.Quantity}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">Status</p>
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                        product.status === 'Available'
                          ? 'bg-green-100 text-green-700'
                          : product.status === 'Sold'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {product.status}
                    </span>
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">Contact</p>
                    <p className="font-semibold">{product.Contact}</p>
                  </div>

                  {/* Seller Badge Section */}
                  {productWithSeller?.seller && (
                    <div className="mt-6 pt-6 border-t border-gray-100">
                      <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
                        <FaStore /> Seller Information
                      </h3>
                      <SellerBadge
                        sellerId={productWithSeller.seller._id}
                        seller={productWithSeller.seller}
                        showDetails={true}
                      />
                    </div>
                  )}

                  {userId && String(userId) !== sellerOwnerId && (
                    <button
                      type="button"
                      onClick={() => {
                        setChatHeading('Chat with seller');
                        setChatPeerId(sellerOwnerId);
                        setSellerChatOpen(true);
                      }}
                      className="mt-4 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 transition shadow-md"
                    >
                      <FaComments /> Chat with seller
                    </button>
                  )}
                  {userId && String(userId) === sellerOwnerId && (
                    <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                      <h3 className="font-semibold text-emerald-900 mb-2">Recent Buyer Chats</h3>
                      {sellerThreads.length === 0 ? (
                        <p className="text-sm text-emerald-800">No conversations yet. When a buyer uses "Chat with seller", their thread appears here.</p>
                      ) : (
                        <ul className="space-y-2">
                          {sellerThreads.map((t) => (
                            <li key={t.peerUserId}>
                              <button
                                type="button"
                                onClick={() => {
                                  setChatHeading(`Chat with ${t.buyerName || 'Buyer'}`);
                                  setChatPeerId(String(t.peerUserId));
                                  setSellerChatOpen(true);
                                }}
                                className="w-full text-left px-3 py-2 rounded-lg bg-white border border-emerald-200 hover:border-emerald-400 transition text-sm"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                                    <span className="text-emerald-700 text-xs font-semibold">
                                      {t.buyerName?.charAt(0).toUpperCase() || 'B'}
                                    </span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-800 truncate">
                                      {t.buyerName || `Buyer …${String(t.peerUserId).slice(-6)}`}
                                    </div>
                                    <div className="text-gray-500 truncate text-sm">
                                      {t.lastMessage || 'Start conversation'}
                                    </div>
                                  </div>
                                </div>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-12 border-t border-gray-200 pt-10">
              {/* Review Section Component */}
              <ReviewSection
                productId={productId}
                sellerId={sellerOwnerId}
                onReviewChange={() => {
                  // Refresh seller badge when reviews change
                  getProductWithSellerBadge(productId).then(setProductWithSeller);
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <SellerChat
        isOpen={sellerChatOpen && !!chatPeerId}
        onClose={() => {
          setSellerChatOpen(false);
          setChatPeerId(null);
        }}
        productId={productId}
        peerUserId={chatPeerId}
        currentUserId={userId}
        productTitle={product.ProductName}
        chatHeading={chatHeading}
        sellerId={sellerOwnerId}
        buyerName={user?.name}
      />
    </>
  );
};

export default ProductDetail;
