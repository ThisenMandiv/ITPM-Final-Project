import { useState, useEffect } from 'react';
import { FaSearch, FaTrash, FaEye, FaCheck, FaTimes } from 'react-icons/fa';
import { useUserStore } from '../store/userStore';

const AdminProducts = () => {
  const { token } = useUserStore();
  const [products, setProducts] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:5001/api/products', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      setProducts(data || []);
      setFilteredProducts(data || []);
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
      setFilteredProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const filtered = products.filter(product =>
      product.ProductName?.toLowerCase().includes(searchInput.toLowerCase()) ||
      product.ownerId?.name?.toLowerCase().includes(searchInput.toLowerCase())
    );
    setFilteredProducts(filtered);
  }, [searchInput, products]);

  const handleDeleteProduct = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        const response = await fetch(`http://localhost:5001/api/products/${productId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          setProducts(products.filter(p => p._id !== productId));
          alert('Product deleted successfully');
        }
      } catch (error) {
        console.error('Error deleting product:', error);
      }
    }
  };

  const handleApproveProduct = async (productId) => {
    try {
      const response = await fetch(`http://localhost:5001/api/products/${productId}/approve`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const updatedProduct = await response.json();
        setProducts(products.map(p => p._id === productId ? updatedProduct : p));
        setShowDetails(false);
        alert('Product approved successfully');
        await fetchProducts();
      }
    } catch (error) {
      console.error('Error approving product:', error);
      alert('Error approving product');
    }
  };

  const handleRejectProduct = async (productId) => {
    if (window.confirm('Are you sure you want to reject this product?')) {
      try {
        const response = await fetch(`http://localhost:5001/api/products/${productId}/reject`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          const updatedProduct = await response.json();
          setProducts(products.map(p => p._id === productId ? updatedProduct : p));
          setShowDetails(false);
          alert('Product rejected');
          await fetchProducts();
        }
      } catch (error) {
        console.error('Error rejecting product:', error);
        alert('Error rejecting product');
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <h1 className="text-4xl font-bold text-gray-800 mb-8">Products Management</h1>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative">
            <FaSearch className="absolute left-4 top-4 text-gray-400 text-lg" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products by name or seller..."
              className="w-full pl-12 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:border-orange-600 focus:outline-none transition"
            />
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <table className="w-full">
            <thead className="bg-orange-600 text-white">
              <tr>
                <th className="px-6 py-4 text-left font-semibold">Product Name</th>
                <th className="px-6 py-4 text-left font-semibold">Seller</th>
                <th className="px-6 py-4 text-left font-semibold">Type</th>
                <th className="px-6 py-4 text-left font-semibold">Price</th>
                <th className="px-6 py-4 text-left font-semibold">Status</th>
                <th className="px-6 py-4 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                    No products found
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product._id} className="border-t border-gray-200 hover:bg-gray-50 transition">
                    <td className="px-6 py-4 font-semibold text-gray-800">{product.ProductName}</td>
                    <td className="px-6 py-4">
                      <div className="text-gray-800 font-medium">{product.ownerId?.name || 'Unknown'}</div>
                      <div className="text-gray-600 text-sm">{product.ownerId?.email || '--'}</div>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{product.ProductType}</td>
                    <td className="px-6 py-4 font-semibold text-green-600">Rs. {product.Price}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                        product.approval_status === 'approved' ? 'bg-green-100 text-green-700' :
                        product.approval_status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                        product.approval_status === 'rejected' ? 'bg-red-100 text-red-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {product.approval_status ? (product.approval_status.charAt(0).toUpperCase() + product.approval_status.slice(1)) : 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center space-x-2">
                      <button
                        onClick={() => {
                          setSelectedProduct(product);
                          setShowDetails(true);
                        }}
                        className="text-blue-600 hover:text-blue-800 transition p-2 hover:bg-blue-100 rounded-lg"
                        title="View Details"
                      >
                        <FaEye />
                      </button>
                      {product.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleApproveProduct(product._id)}
                            className="text-green-600 hover:text-green-800 transition p-2 hover:bg-green-100 rounded-lg"
                            title="Approve Product"
                          >
                            <FaCheck />
                          </button>
                          <button
                            onClick={() => handleRejectProduct(product._id)}
                            className="text-red-600 hover:text-red-800 transition p-2 hover:bg-red-100 rounded-lg"
                            title="Reject Product"
                          >
                            <FaTimes />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleDeleteProduct(product._id)}
                        className="text-red-600 hover:text-red-800 transition p-2 hover:bg-red-100 rounded-lg"
                        title="Delete Product"
                      >
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Product Details Modal */}
        {showDetails && selectedProduct && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl max-w-4xl w-full p-8 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-4xl font-bold text-gray-800">{selectedProduct.ProductName}</h2>
                  <p className="text-gray-600 mt-2 text-lg">{selectedProduct.ProductType}</p>
                </div>
                <button
                  onClick={() => setShowDetails(false)}
                  className="text-gray-600 text-3xl hover:text-gray-800 font-bold"
                >
                  ✕
                </button>
              </div>

              <div className="grid md:grid-cols-3 gap-8 mb-8">
                {/* Product Image */}
                <div className="md:col-span-1">
                  {selectedProduct.image ? (
                    <img
                      src={selectedProduct.image}
                      alt={selectedProduct.ProductName}
                      className="w-full h-64 object-cover rounded-xl border-2 border-gray-200 shadow-lg"
                    />
                  ) : (
                    <div className="w-full h-64 bg-gray-200 rounded-xl flex items-center justify-center text-gray-400">
                      <span className="text-6xl">🖼️</span>
                    </div>
                  )}
                </div>

                {/* Product Details */}
                <div className="md:col-span-2 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <p className="text-blue-600 text-xs font-semibold uppercase">Price</p>
                      <p className="text-2xl font-bold text-blue-700 mt-1">Rs. {selectedProduct.Price}</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <p className="text-green-600 text-xs font-semibold uppercase">Quantity</p>
                      <p className="text-2xl font-bold text-green-700 mt-1">{selectedProduct.Quantity} units</p>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg">
                      <p className="text-purple-600 text-xs font-semibold uppercase">Status</p>
                      <p className={`text-lg font-bold mt-1 ${
                        selectedProduct.approval_status === 'approved' ? 'text-green-600' :
                        selectedProduct.approval_status === 'pending' ? 'text-yellow-600' :
                        'text-red-600'
                      }`}>
                        {selectedProduct.approval_status ? (selectedProduct.approval_status.charAt(0).toUpperCase() + selectedProduct.approval_status.slice(1)) : 'Pending'}
                      </p>
                    </div>
                    <div className="bg-orange-50 p-4 rounded-lg">
                      <p className="text-orange-600 text-xs font-semibold uppercase">Added Date</p>
                      <p className="text-lg font-bold text-orange-700 mt-1">
                        {new Date(selectedProduct.createdDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-600 text-xs font-semibold uppercase mb-2">Description</p>
                    <p className="text-gray-700 text-base leading-relaxed">{selectedProduct.Description}</p>
                  </div>
                </div>
              </div>

              {/* Seller Information */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-xl border-2 border-blue-200 mb-8">
                <h3 className="text-xl font-bold text-gray-800 mb-4">📋 Seller Information</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-gray-600 text-sm font-semibold">Full Name</p>
                    <p className="text-gray-800 font-bold text-lg mt-1">{selectedProduct.ownerId?.name || 'Unknown'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm font-semibold">Email Address</p>
                    <p className="text-gray-800 font-bold text-sm mt-1 break-all">{selectedProduct.ownerId?.email || '-'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm font-semibold">Contact Number</p>
                    <p className="text-gray-800 font-bold text-lg mt-1">{selectedProduct.Contact || '-'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm font-semibold">Seller ID</p>
                    <p className="text-gray-800 font-mono text-xs mt-1 break-all">{selectedProduct.ownerId?._id || '-'}</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowDetails(false)}
                  className="px-6 py-2 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400 font-semibold transition"
                >
                  Close
                </button>
                {selectedProduct.approval_status === 'pending' && (
                  <>
                    <button
                      onClick={() => handleApproveProduct(selectedProduct._id)}
                      className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold transition flex items-center gap-2"
                    >
                      <FaCheck /> Approve
                    </button>
                    <button
                      onClick={() => handleRejectProduct(selectedProduct._id)}
                      className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold transition flex items-center gap-2"
                    >
                      <FaTimes /> Reject
                    </button>
                  </>
                )}
                <button
                  onClick={() => handleDeleteProduct(selectedProduct._id)}
                  className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 font-semibold transition flex items-center gap-2"
                >
                  <FaTrash /> Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Summary */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm">Total Products</p>
            <p className="text-3xl font-bold text-orange-600">{products.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm">Approved Products</p>
            <p className="text-3xl font-bold text-green-600">{products.filter(p => p.approval_status === 'approved').length}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm">Pending Approval</p>
            <p className="text-3xl font-bold text-yellow-600">{products.filter(p => p.approval_status === 'pending').length}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <p className="text-gray-600 text-sm">Rejected Products</p>
            <p className="text-3xl font-bold text-red-600">{products.filter(p => p.approval_status === 'rejected').length}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProducts;
