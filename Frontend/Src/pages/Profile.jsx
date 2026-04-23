import { useState, useEffect } from 'react';
import { FaUser, FaEdit, FaBox, FaPlus, FaBell, FaCheck, FaTimes, FaTrash, FaShoppingCart, FaLock, FaExclamationTriangle, FaSave, FaKey, FaSearch } from 'react-icons/fa';
import ProductFormModal from '../components/ProductFormModal';
import ProfileStrengthMeter from '../components/ProfileStrengthMeter';
import { useUserStore } from '../store/userStore';
import { useProductStore } from '../store/productStore';
import { useBuyRequestStore } from '../store/buyRequestStore';

const Profile = ({ onNavigate, openAddProduct }) => {
  const { user, updateUser, logout, token } = useUserStore();
  const { userProducts, loading, fetchUserProducts, deleteProduct } = useProductStore();
  const { sellerRequests, buyerRequests, fetchSellerRequests, fetchBuyerRequests, rejectRequest, deleteBuyRequest, deleteBuyerRequest, setPaymentDone, setHandoverDone, loading: requestsLoading } = useBuyRequestStore();
  
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  
  // Product filters
  const [productSearch, setProductSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [approvalFilter, setApprovalFilter] = useState('all');
  
  // Tabs: dashboard, settings
  const [mainTab, setMainTab] = useState('dashboard');
  
  // Settings sub-tabs
  const [settingsTab, setSettingsTab] = useState('profile');
  
  // Forms
  const [editForm, setEditForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
    role: user?.role || 'buyer',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  const filteredProducts = userProducts.filter(product => {
    const matchesSearch = productSearch === '' || 
      product.ProductName?.toLowerCase().includes(productSearch.toLowerCase()) ||
      product.Description?.toLowerCase().includes(productSearch.toLowerCase());
    const matchesStatus = statusFilter === 'all' || product.status === statusFilter;
    const matchesApproval = approvalFilter === 'all' || product.approval_status === approvalFilter;
    return matchesSearch && matchesStatus && matchesApproval;
  });

  useEffect(() => {
    if (user?.id) {
      fetchUserProducts(user.id);
      fetchSellerRequests(user.id);
      fetchBuyerRequests(user.id);
    }
  }, [user, fetchUserProducts, fetchSellerRequests, fetchBuyerRequests]);

  useEffect(() => {
    if (openAddProduct) {
      setMainTab('dashboard');
      setModalOpen(true);
      onNavigate('profile');
    }
  }, [openAddProduct, onNavigate]);
  
  useEffect(() => {
    if (user) {
      setEditForm({
        name: user.name || '',
        phone: user.phone || '',
        bio: user.bio || '',
        role: user.role || 'buyer',
      });
    }
  }, [user]);

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 3000);
  };

  // ── Actions (Products / Orders) ──────────────────────────────────
  const handleEdit = (product) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const handleDelete = async (productId) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await deleteProduct(productId);
        if (user?.id) fetchUserProducts(user.id);
      } catch (error) {
        console.error('Error deleting product:', error);
      }
    }
  };

  const handleDeleteAll = async () => {
    if (!userProducts.length) return;
    if (!window.confirm(`Delete all ${userProducts.length} product(s) from your list? This action cannot be undone.`)) return;
    try {
      for (let i = 0; i < userProducts.length; i++) await deleteProduct(userProducts[i]._id);
      if (user?.id) fetchUserProducts(user.id);
    } catch (error) {
      console.error('Error deleting all products:', error);
    }
  };

  const handleAccept = async (requestId) => {
    try { await setPaymentDone(requestId, user.id); } 
    catch (error) { console.error('Error accepting request:', error); }
  };

  const handleHandover = async (requestId) => {
    try { await setHandoverDone(requestId, user.id); }
    catch (error) { console.error('Error marking handover:', error); }
  };

  const handleReject = async (requestId) => {
    if (window.confirm('Are you sure you want to reject this request?')) {
      try { await rejectRequest(requestId, user.id); } 
      catch (error) { console.error('Error rejecting request:', error); }
    }
  };

  const handleDeleteRequest = async (requestId) => {
    if (window.confirm('Are you sure you want to delete this request?')) {
      try { await deleteBuyRequest(requestId, user.id); } 
      catch (error) { console.error('Error deleting request:', error); }
    }
  };

  const handleDeleteAllSellerRequests = async () => {
    if (!sellerRequests.length) return;
    if (!window.confirm(`Delete all ${sellerRequests.length} buyer request(s)? This action cannot be undone.`)) return;
    try {
      for (let i = 0; i < sellerRequests.length; i++) await deleteBuyRequest(sellerRequests[i]._id, user.id);
    } catch (error) {
      console.error('Error deleting all seller requests:', error);
    }
  };

  const handleDeleteAllBuyerRequests = async () => {
    if (!buyerRequests.length) return;
    if (!window.confirm(`Delete all ${buyerRequests.length} order request(s)? This action cannot be undone.`)) return;
    try {
      for (let i = 0; i < buyerRequests.length; i++) await deleteBuyerRequest(buyerRequests[i]._id, user.id);
    } catch (error) {
      console.error('Error deleting all buyer requests:', error);
    }
  };

  // ── Actions (Profile) ─────────────────────────────────────────────
  const getAuthHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('http://localhost:5001/api/users/profile', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Update failed');
      updateUser(data.user);
      showMsg('success', 'Profile updated successfully!');
    } catch (err) {
      showMsg('error', err.message);
    }
    setSaving(false);
  };

  const handlePictureUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append('profilePicture', file);
    
    try {
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`; // Let browser set Content-Type for FormData boundary
      
      const res = await fetch('http://localhost:5001/api/users/profile/picture', {
        method: 'POST',
        headers,
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Picture upload failed');
      
      updateUser({ ...user, profilePicture: data.profilePicture, profileStrength: data.profileStrength });
      showMsg('success', 'Profile picture updated!');
    } catch (err) {
      showMsg('error', err.message);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      return showMsg('error', 'New passwords do not match');
    }
    setSaving(true);
    try {
      const res = await fetch('http://localhost:5001/api/users/change-password', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to change password');
      showMsg('success', 'Password changed successfully!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showMsg('error', err.message);
    }
    setSaving(false);
  };

  const handleDeactivate = async () => {
    if (!window.confirm('Are you sure you want to deactivate your account? You will be logged out.')) return;
    try {
      const res = await fetch('http://localhost:5001/api/users/profile', {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to deactivate account');
      showMsg('success', 'Account deactivated');
      setTimeout(() => logout(), 1500);
    } catch (err) {
      showMsg('error', err.message);
    }
  };

  const getInitials = (name) =>
    name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '??';

  return (
    <div className="bg-gray-50">

      <div className="max-w-6xl mx-auto px-4 py-8">
        
        {/* Main Tab Navigation */}
        <div className="flex bg-white rounded-xl shadow-md p-2 mb-6 gap-2 border border-gray-100 overflow-x-auto">
          <button
            onClick={() => setMainTab('dashboard')}
            className={`px-6 py-3 rounded-lg font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
              mainTab === 'dashboard' ? 'bg-green-600 text-white' : 'bg-transparent text-gray-600 hover:bg-green-50'
            }`}
          >
            <FaBox /> Dashboard
          </button>
          <button
            onClick={() => setMainTab('settings')}
            className={`px-6 py-3 rounded-lg font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
              mainTab === 'settings' ? 'bg-green-600 text-white' : 'bg-transparent text-gray-600 hover:bg-green-50'
            }`}
          >
            <FaUser /> Profile Settings
          </button>
        </div>
        
        {msg.text && (
          <div className={`p-4 mb-6 rounded-lg shadow-sm flex items-center gap-3 font-semibold ${msg.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
            {msg.type === 'success' && <FaCheck className="text-xl" />}
            {msg.type === 'error' && <FaTimes className="text-xl" />}
            {msg.text}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Left Column: User Overview */}
            <div className="col-span-1 md:col-span-1 flex flex-col gap-6">
            <div className="bg-white rounded-xl shadow-md p-6 text-center border border-gray-100">
              <div className="relative mx-auto w-32 h-32 mb-4">
                {user?.profilePicture ? (
                  <img src={`http://localhost:5001${user.profilePicture}`} alt="profile" className="w-full h-full object-cover rounded-full border-4 border-green-100 shadow-sm" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-green-400 to-emerald-600 rounded-full flex items-center justify-center text-4xl font-bold text-white shadow-sm">
                    {getInitials(user?.name)}
                  </div>
                )}
                {mainTab === 'settings' && (
                  <label className="absolute bottom-0 right-0 w-10 h-10 bg-white shadow-lg border border-gray-200 text-green-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-green-50 transition-colors">
                    <FaEdit />
                    <input type="file" accept="image/*" onChange={handlePictureUpload} className="hidden" />
                  </label>
                )}
              </div>
              <h1 className="text-xl font-bold text-gray-800">{user?.name}</h1>
              <p className="text-sm text-gray-500 mb-2">{user?.email}</p>
              <div className="inline-block px-3 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full uppercase tracking-wider">
                {user?.role || 'Buyer'}
              </div>
              
              {user?.bio && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg text-sm text-gray-600 italic">
                  "{user.bio}"
                </div>
              )}
            </div>

            <ProfileStrengthMeter profileStrength={user?.profileStrength} />
          </div>

          {/* Right Column: Dashboard or Settings */}
          <div className="col-span-1 md:col-span-3 flex flex-col gap-8">
            
            {mainTab === 'dashboard' && (
              <>
                {/* My Products */}
                <div className="bg-green-50 rounded-xl shadow-lg p-8">
                  {/* ... Rest of existing dashboard ... */}
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 mb-8">
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                      <FaBox className="text-green-600" />
                      My Products ({filteredProducts.length})
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                      >
                        <FaPlus /> Add Product
                      </button>
                    </div>
                  </div>

                  {userProducts.length > 0 && (
                    <div className="mb-6 p-4 bg-white rounded-lg border border-gray-200">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="relative">
                          <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input
                            type="text"
                            placeholder="Search products..."
                            value={productSearch}
                            onChange={(e) => setProductSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:bg-white outline-none"
                          />
                        </div>
                        <select
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                          className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:bg-white outline-none"
                        >
                          <option value="all">All Status</option>
                          <option value="Available">Available</option>
                          <option value="Sold">Sold</option>
                          <option value="Reserved">Reserved</option>
                        </select>
                        <select
                          value={approvalFilter}
                          onChange={(e) => setApprovalFilter(e.target.value)}
                          className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-green-500 focus:bg-white outline-none"
                        >
                          <option value="all">All Approval</option>
                          <option value="approved">Approved</option>
                          <option value="pending">Pending</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {loading ? (
                    <div className="flex justify-center py-12">
                      <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-green-600"></div>
                    </div>
                  ) : userProducts.length === 0 ? (
                    <div className="text-center py-12">
                      <FaBox className="mx-auto text-4xl text-gray-300 mb-4" />
                      <p className="text-gray-600 mb-6">You haven't added any products yet</p>
                      <button
                        onClick={() => setModalOpen(true)}
                        className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                      >
                        Add Your First Product
                      </button>
                    </div>
                  ) : filteredProducts.length === 0 ? (
                    <div className="text-center py-12">
                      <FaBox className="mx-auto text-4xl text-gray-300 mb-4" />
                      <p className="text-gray-600 mb-6">No products match your filters</p>
                      <button
                        onClick={() => { setProductSearch(''); setStatusFilter('all'); setApprovalFilter('all'); }}
                        className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
                      >
                        Clear Filters
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredProducts.map(product => (
                        <div
                          key={product._id}
                          className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 overflow-hidden"
                        >
                          <div className="p-5">
                            <div className="relative flex justify-center mb-4">
                              <span className={`absolute top-0 right-8 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider z-10 ${
                                product.approval_status === 'approved' ? 'bg-green-100 text-green-700' :
                                product.approval_status === 'rejected' ? 'bg-red-100 text-red-700' :
                                'bg-yellow-100 text-yellow-700'
                              }`}>
                                {product.approval_status || 'pending'}
                              </span>
                              {product.image ? (
                                <img src={product.image} alt={product.ProductName} className="w-24 h-24 object-cover rounded-full border-4 border-green-100 shadow-sm" />
                              ) : (
                                <div className="w-24 h-24 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full flex items-center justify-center shadow-sm">
                                  <FaBox className="text-white text-2xl" />
                                </div>
                              )}
                            </div>
                            
                            <h3 className="text-lg font-bold text-gray-800 text-center mb-2">{product.ProductName}</h3>
                            
                            <p className="text-sm text-gray-500 text-center mb-4 line-clamp-2">{product.Description}</p>
                            
                            <div className="text-center mb-4">
                              <span className="text-2xl font-bold text-green-600">Rs. {product.Price}</span>
                            </div>
                            
                            <div className="flex justify-center gap-3 mb-4">
                              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                product.status === 'Available' ? 'bg-green-100 text-green-700' :
                                product.status === 'Sold' ? 'bg-red-100 text-red-700' :
                                product.status === 'Reserved' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-gray-100 text-gray-700'
                              }`}>
                                {product.status || 'Available'}
                              </span>
                            </div>
                            
                            <div className="flex gap-2" onClick={e => e.stopPropagation()}>
                              <button 
                                onClick={() => handleEdit(product)} 
                                className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition flex items-center justify-center gap-2"
                              >
                                <FaEdit /> Update
                              </button>
                              <button 
                                onClick={() => handleDelete(product._id)} 
                                className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium transition flex items-center justify-center gap-2"
                              >
                                <FaTrash /> Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Buyer Details */}
                <div className="bg-green-50 rounded-xl shadow-lg p-8">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 mb-8">
                    <div className="flex items-center gap-2">
                      <FaBell className="text-green-600 text-xl" />
                      <h2 className="text-2xl font-bold text-gray-800">Buyer Requests</h2>
                    </div>
                    {sellerRequests.length > 0 && (
                      <button onClick={handleDeleteAllSellerRequests} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium transition flex items-center gap-2">
                        <FaTrash /> Delete All
                      </button>
                    )}
                  </div>

                  {sellerRequests.length === 0 ? (
                    <div className="text-center py-12">
                      <FaBell className="mx-auto text-4xl text-gray-300 mb-4" />
                      <p className="text-gray-500">No buyer requests yet</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {sellerRequests.map(request => (
                        <div key={request._id} className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 overflow-hidden">
                          <div className="p-5">
                            <div className="relative flex justify-center mb-4">
                              {request.productId?.image ? (
                                <img src={request.productId.image} alt={request.productId?.ProductName} className="w-24 h-24 object-cover rounded-full border-4 border-green-100 shadow-sm" />
                              ) : (
                                <div className="w-24 h-24 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full flex items-center justify-center shadow-sm">
                                  <FaBox className="text-white text-2xl" />
                                </div>
                              )}
                            </div>
                            
                            <h3 className="text-lg font-bold text-gray-800 text-center mb-2">{request.productId?.ProductName || 'N/A'}</h3>
                            <p className="text-sm text-gray-500 text-center mb-1">{request.buyerName || 'N/A'}</p>
                            
                            <div className="mb-3">
                              <p className="text-xs text-gray-500 text-center uppercase font-semibold">Quantity Requested</p>
                              <p className="text-lg font-bold text-green-600 text-center">{request.quantity || 1}</p>
                            </div>
                            
                            {request.description && (
                              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                                <p className="text-xs text-gray-500 text-center uppercase font-semibold mb-1">Buyer's Note</p>
                                <p className="text-sm text-gray-700 text-center italic line-clamp-2">{request.description}</p>
                              </div>
                            )}
                            
                            <p className="text-sm text-green-600 text-center mb-4">{request.contactNumber || 'N/A'}</p>
                            
                            <div className="flex justify-center gap-2 mb-4">
                              {request.rejected ? (
                                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-red-100 text-red-700">Rejected</span>
                              ) : request.handoverDone ? (
                                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-indigo-100 text-indigo-700">Completed</span>
                              ) : request.paymentDone ? (
                                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-green-100 text-green-700">Accepted</span>
                              ) : (
                                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-yellow-100 text-yellow-700">Pending</span>
                              )}
                            </div>
                            
                            <div className="flex gap-2">
                              {request.rejected || request.handoverDone ? (
                                <button onClick={() => handleDeleteRequest(request._id)} className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium transition flex items-center justify-center gap-2">
                                  <FaTrash /> Delete
                                </button>
                              ) : request.paymentDone ? (
                                <button onClick={() => handleHandover(request._id)} className="flex-1 px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium transition flex items-center justify-center gap-2">
                                  <FaCheck /> Handover
                                </button>
                              ) : (
                                <>
                                  <button onClick={() => handleAccept(request._id)} className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium transition flex items-center justify-center gap-2">
                                    <FaCheck /> Accept
                                  </button>
                                  <button onClick={() => handleReject(request._id)} className="flex-1 px-3 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 text-sm font-medium transition flex items-center justify-center gap-2">
                                    <FaTimes /> Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* My Orders */}
                <div className="bg-green-50 rounded-xl shadow-lg p-8">
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 mb-8">
                    <div className="flex items-center gap-2">
                      <FaShoppingCart className="text-green-600 text-xl" />
                      <h2 className="text-2xl font-bold text-gray-800">My Orders</h2>
                    </div>
                    {buyerRequests.length > 0 && (
                      <button onClick={handleDeleteAllBuyerRequests} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium transition flex items-center gap-2">
                        <FaTrash /> Delete All
                      </button>
                    )}
                  </div>

                  {requestsLoading ? (
                    <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-12 w-12 border-t-4 border-green-600"></div></div>
                  ) : buyerRequests.length === 0 ? (
                    <div className="text-center py-12">
                      <FaShoppingCart className="mx-auto text-4xl text-gray-300 mb-4" />
                      <p className="text-gray-500">No orders yet</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {buyerRequests.map(request => (
                        <div key={request._id} className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 overflow-hidden">
                          <div className="p-5">
                            <div className="relative flex justify-center mb-4">
                              {request.productId?.image ? (
                                <img src={request.productId.image} alt={request.productId?.ProductName} className="w-24 h-24 object-cover rounded-full border-4 border-green-100 shadow-sm" />
                              ) : (
                                <div className="w-24 h-24 bg-gradient-to-br from-green-400 to-emerald-600 rounded-full flex items-center justify-center shadow-sm">
                                  <FaBox className="text-white text-2xl" />
                                </div>
                              )}
                            </div>
                            
                            <h3 className="text-lg font-bold text-gray-800 text-center mb-2">{request.productId?.ProductName || 'N/A'}</h3>
                            
                            <div className="mb-3">
                              <p className="text-xs text-gray-500 text-center uppercase font-semibold">Quantity Requested</p>
                              <p className="text-lg font-bold text-green-600 text-center">{request.quantity || 1}</p>
                            </div>
                            
                            {request.description && (
                              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                                <p className="text-xs text-gray-500 text-center uppercase font-semibold mb-1">My Note</p>
                                <p className="text-sm text-gray-700 text-center italic line-clamp-2">{request.description}</p>
                              </div>
                            )}
                            
                            <div className="flex justify-center mb-4">
                              {request.rejected ? (
                                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-red-100 text-red-700">Rejected</span>
                              ) : request.handoverDone ? (
                                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-indigo-100 text-indigo-700">Completed</span>
                              ) : request.paymentDone ? (
                                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-green-100 text-green-700">Accepted</span>
                              ) : (
                                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-yellow-100 text-yellow-700">Pending</span>
                              )}
                            </div>
                            
                            <div className="flex gap-2">
                              <button onClick={() => handleDeleteRequest(request._id)} className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium transition flex items-center justify-center gap-2">
                                <FaTrash /> Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {mainTab === 'settings' && (
              <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                <div className="flex border-b border-gray-200">
                  <button onClick={() => setSettingsTab('profile')} className={`flex-1 py-4 font-semibold flex justify-center items-center gap-2 ${settingsTab === 'profile' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600' : 'text-gray-600 hover:bg-gray-50'}`}>
                    <FaEdit /> Edit Profile
                  </button>
                  <button onClick={() => setSettingsTab('security')} className={`flex-1 py-4 font-semibold flex justify-center items-center gap-2 ${settingsTab === 'security' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600' : 'text-gray-600 hover:bg-gray-50'}`}>
                    <FaLock /> Security
                  </button>
                  <button onClick={() => setSettingsTab('danger')} className={`flex-1 py-4 font-semibold flex justify-center items-center gap-2 ${settingsTab === 'danger' ? 'bg-red-50 text-red-700 border-b-2 border-red-600' : 'text-gray-600 hover:bg-gray-50'}`}>
                    <FaExclamationTriangle /> Danger Zone
                  </button>
                </div>

                <div className="p-8">
                  {settingsTab === 'profile' && (
                    <div>
                      <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2"><FaEdit className="text-blue-600" /> General Information</h3>
                      <form onSubmit={handleProfileUpdate} className="space-y-5">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                            <input type="text" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                            <input type="tel" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} placeholder="+94 7X XXX XXXX" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Account Role</label>
                          <select className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all appearance-none" value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}>
                            <option value="buyer">Buyer</option>
                            <option value="seller">Seller</option>
                            <option value="both">Both (Buyer & Seller)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Bio / Description</label>
                          <textarea className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all min-h-[120px]" value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} placeholder="Tell others about what you usually buy or sell..." />
                        </div>
                        <button type="submit" disabled={saving} className="mt-4 px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 w-full transition-colors disabled:opacity-70">
                          {saving ? 'Saving...' : <><FaSave /> Save Profile Settings</>}
                        </button>
                      </form>
                    </div>
                  )}

                  {settingsTab === 'security' && (
                    <div>
                      <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2"><FaLock className="text-gray-600" /> Change Password</h3>
                      <form onSubmit={handlePasswordChange} className="space-y-5 max-w-md">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Current Password</label>
                          <input type="password" required className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">New Password <span className="text-xs font-normal text-gray-500 ml-1">(min 6 chars)</span></label>
                          <input type="password" required minLength={6} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Confirm New Password</label>
                          <input type="password" required className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none" value={pwForm.confirmPassword} onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })} />
                        </div>
                        <button type="submit" disabled={saving} className="mt-4 px-6 py-3 bg-gray-800 text-white font-bold rounded-lg hover:bg-black flex items-center justify-center gap-2 w-full transition-colors disabled:opacity-70">
                          {saving ? 'Updating...' : <><FaKey /> Update Password</>}
                        </button>
                      </form>
                    </div>
                  )}

                  {settingsTab === 'danger' && (
                    <div>
                      <h3 className="text-xl font-bold text-red-600 mb-4 flex items-center gap-2"><FaExclamationTriangle /> Danger Zone</h3>
                      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                        <h4 className="text-lg font-bold text-red-800 mb-2">Deactivate Account</h4>
                        <p className="text-red-600 text-sm mb-6 max-w-2xl">
                          Deactivating your account will hide your profile, listings, and requests. Your account data will remain intact, but you won't be able to log in until an administrator reactivates it or you contact support.
                        </p>
                        <button onClick={handleDeactivate} className="px-6 py-3 bg-red-600 text-white font-bold rounded-lg hover:bg-red-700 flex items-center gap-2 transition-colors">
                          <FaTrash /> Deactivate My Account
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {modalOpen && (
        <ProductFormModal
          setModalOpen={setModalOpen}
          fetchProducts={fetchUserProducts}
          editingProduct={editingProduct}
          onProductCreated={() => {
            setModalOpen(false);
            setEditingProduct(null);
            setTimeout(() => { if (user?.id) fetchUserProducts(user.id); }, 500);
          }}
        />
      )}
    </div>
  );
};

export default Profile;
