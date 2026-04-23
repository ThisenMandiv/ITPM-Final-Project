import { useState } from 'react';
import { FaUsers, FaBox, FaCalendar, FaTrophy, FaStar, FaSignOutAlt, FaBars, FaTimes } from 'react-icons/fa';
import { useUserStore } from '../store/userStore';
import AdminUserManagement from './AdminUserManagement';
import AdminProducts from './AdminProducts';
import AdminEvents from './AdminEvents';
import AdminSports from './AdminSports';
import AdminReview from './AdminReview';

const AdminDashboard = ({ onNavigate }) => {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { logout } = useUserStore();

  const adminMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: FaUsers },
    { id: 'users', label: 'User Management', icon: FaUsers },
    { id: 'products', label: 'Products', icon: FaBox },
    { id: 'events', label: 'Events', icon: FaCalendar },
    { id: 'sports', label: 'Sports', icon: FaTrophy },
    { id: 'review', label: 'Reviews', icon: FaStar },
  ];

  const handleLogout = async () => {
    await logout();
    onNavigate('login');
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'users':
        return <AdminUserManagement />;
      case 'products':
        return <AdminProducts />;
      case 'events':
        return <AdminEvents />;
      case 'sports':
        return <AdminSports />;
      case 'review':
        return <AdminReview />;
      default:
        return (
          <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-6 py-12">
              <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-lg shadow-lg p-8 text-white">
                <h1 className="text-4xl font-bold mb-4">Welcome to Admin Panel</h1>
                <p className="text-lg opacity-90">Manage users, products, events, sports events, and reviews from here.</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-12">
                {adminMenuItems.map(item => {
                  if (item.id === 'dashboard') return null;
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.id}
                      onClick={() => setCurrentPage(item.id)}
                      className="bg-white rounded-lg shadow-lg p-6 cursor-pointer hover:shadow-xl transition transform hover:scale-105"
                    >
                      <Icon className="text-4xl text-orange-600 mb-4" />
                      <h3 className="text-xl font-semibold text-gray-800">{item.label}</h3>
                      <p className="text-gray-600 mt-2">Manage {item.label.toLowerCase()}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-gradient-to-b from-orange-700 to-orange-900 text-white transition-all duration-300 shadow-lg fixed h-screen overflow-y-auto`}>
        {/* Logo */}
        <div className="p-6 text-center border-b border-orange-600">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-2xl float-right hover:bg-orange-600 p-2 rounded-lg transition"
          >
            {sidebarOpen ? <FaTimes /> : <FaBars />}
          </button>
          <div className="text-4xl mb-2">⚙️</div>
          {sidebarOpen && <h2 className="text-lg font-bold">Admin Panel</h2>}
        </div>

        {/* Menu */}
        <nav className="p-4 space-y-2">
          {adminMenuItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={`w-full flex items-center gap-4 px-4 py-3 rounded-lg transition ${
                  currentPage === item.id
                    ? 'bg-orange-600 text-white font-semibold'
                    : 'hover:bg-orange-700 text-orange-100'
                }`}
              >
                <Icon className="text-xl" />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-orange-600 bg-orange-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 bg-red-600 hover:bg-red-700 rounded-lg transition font-semibold"
          >
            <FaSignOutAlt className="text-xl" />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className={`${sidebarOpen ? 'ml-64' : 'ml-20'} flex-1 transition-all duration-300`}>
        {renderPage()}
      </div>
    </div>
  );
};

export default AdminDashboard;
