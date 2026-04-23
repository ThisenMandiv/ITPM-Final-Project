import { useState, useEffect } from 'react';
import { 
  FaSearch, FaTrash, FaEdit, FaUserPlus, 
  FaTimes, FaEnvelope, FaUser, FaPhone, 
  FaUserTag, FaCheckCircle, FaExclamationCircle 
} from 'react-icons/fa';
import { useUserStore } from '../store/userStore';

const AdminUserManagement = () => {
  const { token } = useUserStore();
  const [users, setUsers] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [filteredUsers, setFilteredUsers] = useState([]);
  
  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  
  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
    phone: '',
    isActive: true
  });

  const [alert, setAlert] = useState({ show: false, message: '', type: '' });

  useEffect(() => {
    fetchUsers();
  }, []);

  const showAlert = (message, type = 'success') => {
    setAlert({ show: true, message, type });
    setTimeout(() => setAlert({ show: false, message: '', type: '' }), 3000);
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      console.log("Fetching users with token:", token ? token.substring(0, 20) + "..." : "MISSING");
      const response = await fetch('http://localhost:5001/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setUsers(data.users || []);
        setFilteredUsers(data.users || []);
      } else {
        showAlert(data.message || 'Error fetching users', 'error');
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      showAlert('Connection error. Is backend running?', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const filtered = users.filter(user =>
      user.name?.toLowerCase().includes(searchInput.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchInput.toLowerCase())
    );
    setFilteredUsers(filtered);
  }, [searchInput, users]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:5001/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (response.ok) {
        showAlert('User created successfully');
        setShowAddModal(false);
        setFormData({ name: '', email: '', password: '', role: 'user', phone: '', isActive: true });
        fetchUsers();
      } else {
        showAlert(data.message || 'Error creating user', 'error');
      }
    } catch (error) {
      showAlert('Error creating user', 'error');
    }
  };

  const handleEditUser = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://localhost:5001/api/admin/users/${selectedUser._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (response.ok) {
        showAlert('User updated successfully');
        setShowEditModal(false);
        fetchUsers();
      } else {
        showAlert(data.message || 'Error updating user', 'error');
      }
    } catch (error) {
      showAlert('Error updating user', 'error');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user? This will also delete all their products.')) {
      try {
        const response = await fetch(`http://localhost:5001/api/admin/users/${userId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        if (response.ok) {
          showAlert('User deleted successfully');
          fetchUsers();
        } else {
          const data = await response.json();
          showAlert(data.message || 'Error deleting user', 'error');
        }
      } catch (error) {
        showAlert('Error deleting user', 'error');
      }
    }
  };

  const openEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone || '',
      isActive: user.isActive,
      bio: user.bio || ''
    });
    setShowEditModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-12 relative">
      {/* Alert Notification */}
      {alert.show && (
        <div className={`fixed top-6 right-6 z-[100] px-6 py-4 rounded-lg shadow-2xl flex items-center gap-3 animate-slide-in ${
          alert.type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white'
        }`}>
          {alert.type === 'error' ? <FaExclamationCircle /> : <FaCheckCircle />}
          <span className="font-semibold">{alert.message}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">User Management</h1>
            <p className="text-gray-500 mt-2 text-lg">Manage platform users, roles, and account statuses.</p>
          </div>
          <button
            onClick={() => {
              setFormData({ name: '', email: '', password: '', role: 'user', phone: '', isActive: true });
              setShowAddModal(true);
            }}
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-green-600 to-green-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:shadow-green-200 transition-all transform hover:-translate-y-1 active:scale-95"
          >
            <FaUserPlus /> <span>Add New User</span>
          </button>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          {[
            { label: 'Total Users', value: users.length, icon: FaUser, color: 'blue' },
            { label: 'Active', value: users.filter(u => u.isActive).length, icon: FaCheckCircle, color: 'green' },
            { label: 'Admins', value: users.filter(u => u.role === 'admin').length, icon: FaUserTag, color: 'purple' },
            { label: 'Total Products', value: users.reduce((sum, u) => sum + (u.productCount || 0), 0), icon: FaExclamationCircle, color: 'orange' },
          ].map((stat, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5">
              <div className={`w-14 h-14 rounded-xl bg-${stat.color}-50 flex items-center justify-center text-${stat.color}-600 text-2xl`}>
                <stat.icon />
              </div>
              <div>
                <p className="text-gray-500 text-sm font-medium">{stat.label}</p>
                <p className="text-3xl font-black text-gray-900">{stat.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Search Bar */}
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mb-8">
          <div className="relative">
            <FaSearch className="absolute left-5 top-1/2 transform -translate-y-1/2 text-gray-400 text-xl" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search users by name or email address..."
              className="w-full pl-14 pr-6 py-4 bg-gray-50 border-none rounded-xl focus:ring-4 focus:ring-green-100 focus:bg-white transition-all text-lg placeholder-gray-400"
            />
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100">
                  <th className="px-8 py-5 text-sm font-bold text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-8 py-5 text-sm font-bold text-gray-500 uppercase tracking-wider">Role</th>
                  <th className="px-8 py-5 text-sm font-bold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-8 py-5 text-sm font-bold text-gray-500 uppercase tracking-wider">Stats</th>
                  <th className="px-8 py-5 text-sm font-bold text-gray-500 uppercase tracking-wider">Joined</th>
                  <th className="px-8 py-5 text-center text-sm font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-8 py-20 text-center">
                      <div className="flex flex-col items-center gap-3 text-gray-400">
                        <FaUser className="text-6xl opacity-20" />
                        <p className="text-xl font-medium">No users found matching your search</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user._id} className="hover:bg-gray-50/80 transition-colors group">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-100 to-red-100 flex items-center justify-center text-orange-600 font-bold text-xl uppercase shadow-sm">
                            {user.profilePicture ? (
                              <img src={`http://localhost:5001/uploads/${user.profilePicture}`} alt="" className="w-full h-full rounded-full object-cover" />
                            ) : user.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 text-lg group-hover:text-orange-600 transition-colors">{user.name}</div>
                            <div className="text-gray-500 text-sm flex items-center gap-1">
                              <FaEnvelope className="text-xs" /> {user.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest ${
                          user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                          user.role === 'seller' ? 'bg-blue-100 text-blue-700' :
                          user.role === 'buyer' ? 'bg-orange-100 text-orange-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${user.isActive ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-red-500'}`}></span>
                          <span className={`font-semibold ${user.isActive ? 'text-green-600' : 'text-red-600'}`}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="text-gray-700 font-bold">{user.productCount || 0} <span className="text-gray-400 font-medium text-sm">products</span></div>
                      </td>
                      <td className="px-8 py-5 text-gray-500 font-medium">
                        {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center justify-center gap-3">
                          <button 
                            onClick={() => openEditModal(user)}
                            className="p-3 text-blue-600 hover:bg-blue-50 rounded-xl transition-colors shadow-sm bg-white border border-blue-100"
                            title="Edit User"
                          >
                            <FaEdit size={18} />
                          </button>
                          <button 
                            onClick={() => handleDeleteUser(user._id)}
                            className="p-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors shadow-sm bg-white border border-red-100"
                            title="Delete User"
                          >
                            <FaTrash size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {(showAddModal || showEditModal) && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => { setShowAddModal(false); setShowEditModal(false); }}></div>
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl relative overflow-hidden animate-pop-in">
            {/* Modal Header */}
            <div className="p-8 bg-gradient-to-r from-green-600 to-green-700 text-white">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-3xl font-black">{showEditModal ? 'Edit User Profile' : 'Register New User'}</h2>
                  <p className="opacity-80 mt-1">{showEditModal ? 'Update account information and roles' : 'Complete the form to onboard a new user'}</p>
                </div>
                <button
                  onClick={() => { setShowAddModal(false); setShowEditModal(false); }}
                  className="p-2 hover:bg-white/20 rounded-xl transition-colors"
                >
                  <FaTimes size={24} />
                </button>
              </div>
            </div>

            <form onSubmit={showEditModal ? handleEditUser : handleAddUser} className="p-8 space-y-6">
              {/* Basic Information Section */}
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <span className="text-green-600">👤</span>
                  </div>
                  <h4 className="text-lg font-semibold text-gray-800">Basic Information</h4>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors"
                      placeholder="John Doe"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>
              </div>

              {/* Account Security Section */}
              {!showEditModal && (
                <div className="mb-8">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                      <span className="text-green-600">🔒</span>
                    </div>
                    <h4 className="text-lg font-semibold text-gray-800">Account Security</h4>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="password"
                      name="password"
                      required
                      value={formData.password}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors"
                      placeholder="Minimum 6 characters"
                      minLength="6"
                    />
                  </div>
                </div>
              )}

              {/* Contact & Role Section */}
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <span className="text-green-600">📞</span>
                  </div>
                  <h4 className="text-lg font-semibold text-gray-800">Contact & Role</h4>
                </div>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors"
                      placeholder="+94 7X XXX XXXX"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      System Role <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="role"
                      value={formData.role}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors bg-white"
                    >
                      <option value="user">👤 Standard User</option>
                      <option value="buyer">🛒 Buyer</option>
                      <option value="seller">🏪 Seller</option>
                      <option value="both">🤝 Buyer & Seller</option>
                      <option value="admin">⚡ Administrator</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Account Status Section */}
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <span className="text-green-600">⚙️</span>
                  </div>
                  <h4 className="text-lg font-semibold text-gray-800">Account Status</h4>
                </div>
                <div className="flex items-center gap-3 p-4 bg-green-50 rounded-xl border border-green-200">
                  <input
                    type="checkbox"
                    name="isActive"
                    id="isActive"
                    checked={formData.isActive}
                    onChange={handleInputChange}
                    className="w-5 h-5 rounded text-green-600 focus:ring-green-500 border-gray-300"
                  />
                  <label htmlFor="isActive" className="font-medium text-green-900 cursor-pointer">
                    Activate this account immediately
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setShowEditModal(false); }}
                  className="flex-1 py-3 px-6 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-[2] py-3 px-6 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-colors font-medium shadow-lg"
                >
                  {showEditModal ? 'Save Changes' : 'Create User Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes slide-in {
          0% { transform: translateX(100%); opacity: 0; }
          100% { transform: translateX(0); opacity: 1; }
        }
        @keyframes pop-in {
          0% { transform: scale(0.95); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        .animate-slide-in { animation: slide-in 0.3s ease-out; }
        .animate-pop-in { animation: pop-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
      `}} />
    </div>
  );
};

export default AdminUserManagement;
