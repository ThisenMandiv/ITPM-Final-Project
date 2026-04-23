import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
// Notification logic from Navbar.jsx
const NOTIFICATION_SEEN_KEY = 'student_market_seen_notifications';
const REGISTRATION_NOTIFICATIONS_KEY = 'student_market_registration_notifications';
const REQUEST_NOTIFICATIONS_KEY = 'student_market_request_notifications';
const ADMIN_NOTIFICATIONS_KEY = 'student_market_admin_notifications';

function readSeenMap() {
  try {
    const raw = localStorage.getItem(NOTIFICATION_SEEN_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed;
  } catch {
    return {};
  }
}
function readRegistrationNotifications() {
  try {
    const raw = localStorage.getItem(REGISTRATION_NOTIFICATIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}
function readRequestNotifications() {
  try {
    const raw = localStorage.getItem(REQUEST_NOTIFICATIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}
function readAdminNotifications() {
  try {
    const raw = localStorage.getItem(ADMIN_NOTIFICATIONS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

import { FaHome, FaBox, FaCalendar, FaTrophy, FaUserCircle, FaComments, FaStar, FaSignOutAlt, FaChevronDown } from 'react-icons/fa';
import { useUserStore } from '../store/userStore';
import { useBuyRequestStore } from '../store/buyRequestStore';
import { useChatStore } from '../store/chatStore';
import ChatList from './ChatList';
import { io } from 'socket.io-client';

const Navigation = ({ currentPage, onNavigate }) => {
  const { user, logout } = useUserStore();
  const unreadCount = useBuyRequestStore((s) => s.unreadCount);
  const buyerUnreadCount = useBuyRequestStore((s) => s.buyerUnreadCount);
  const fetchUnreadCount = useBuyRequestStore((s) => s.fetchUnreadCount);
  const fetchBuyerUnreadCount = useBuyRequestStore((s) => s.fetchBuyerUnreadCount);
  const { getUnreadCount, addMessage } = useChatStore();
  const [chatListOpen, setChatListOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  // Notification bell state
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifUnreadCount, setNotifUnreadCount] = useState(0);
  const bellRef = useRef(null);

  const isStudent = user?.role === 'student';
  const isAdminRole = user?.role === 'admin';

  const getSeenIds = useCallback((username) => {
    const key = username?.trim().toLowerCase();
    if (!key) return [];
    const map = readSeenMap();
    return Array.isArray(map[key]) ? map[key] : [];
  }, []);

  const markNotificationsAsSeen = useCallback((ids) => {
    const usernameKey = user?.username?.trim().toLowerCase();
    if (!usernameKey || !Array.isArray(ids) || ids.length === 0) return;
    const map = readSeenMap();
    const existing = Array.isArray(map[usernameKey]) ? map[usernameKey] : [];
    const merged = Array.from(new Set([...existing, ...ids.filter(Boolean)]));
    map[usernameKey] = merged;
    localStorage.setItem(NOTIFICATION_SEEN_KEY, JSON.stringify(map));
  }, [user?.username]);

  const fetchSubmissionUpdates = useCallback(async () => {
    if (!user?.username) {
      setNotifications([]);
      setNotifUnreadCount(0);
      return;
    }
    if (isAdminRole) {
      const adminNotifs = readAdminNotifications();
      const adminKey = user.username.trim().toLowerCase();
      const replies = Array.isArray(adminNotifs[adminKey]) ? adminNotifs[adminKey] : [];
      setNotifications(replies);
      const seenIds = getSeenIds(user.username);
      const unread = replies.filter((item) => !seenIds.includes(item.id)).length;
      setNotifUnreadCount(unread);
      return;
    }
    if (!isStudent) {
      setNotifications([]);
      setNotifUnreadCount(0);
      return;
    }
    const registrationMap = readRegistrationNotifications();
    const requestMap = readRequestNotifications();
    const studentKey = user.username.trim().toLowerCase();
    const registrationUpdates = Array.isArray(registrationMap[studentKey])
      ? registrationMap[studentKey]
      : [];
    const requestUpdates = Array.isArray(requestMap[studentKey])
      ? requestMap[studentKey]
      : [];
    const merged = [...requestUpdates, ...registrationUpdates]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 20);
    setNotifications(merged);
    const seenIds = getSeenIds(user.username);
    const unread = merged.filter((item) => !seenIds.includes(item.id)).length;
    setNotifUnreadCount(unread);
  }, [isStudent, isAdminRole, user?.username, getSeenIds]);

  useEffect(() => {
    fetchSubmissionUpdates();
  }, [fetchSubmissionUpdates]);

  useEffect(() => {
    const onRefresh = () => {
      fetchSubmissionUpdates();
    };
    window.addEventListener('student-notifications-refresh', onRefresh);
    window.addEventListener('admin-notifications-refresh', onRefresh);
    return () => {
      window.removeEventListener('student-notifications-refresh', onRefresh);
      window.removeEventListener('admin-notifications-refresh', onRefresh);
    };
  }, [fetchSubmissionUpdates]);

  useEffect(() => {
    if ((!isStudent && !isAdminRole) || !user?.username) return undefined;
    const interval = setInterval(() => {
      fetchSubmissionUpdates();
    }, 12000);
    return () => clearInterval(interval);
  }, [isStudent, isAdminRole, user?.username, fetchSubmissionUpdates]);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!showNotifications) return;
      if (!bellRef.current) return;
      if (bellRef.current.contains(event.target)) return;
      setShowNotifications(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [showNotifications]);

  const toggleNotifications = () => {
    setShowNotifications((prev) => {
      const next = !prev;
      if (next) {
        markNotificationsAsSeen(notifications.map((item) => item.id));
        setNotifUnreadCount(0);
      }
      return next;
    });
  };

  const handleNotificationClick = (item) => {
    markNotificationsAsSeen([item.id]);
    setNotifUnreadCount((prev) => Math.max(0, prev - 1));
    setShowNotifications(false);
    setUserMenuOpen(false);
    // You can add navigation logic here if needed
  };

  // Background Socket for Notifications
  useEffect(() => {
    if (!user?.id) return;

    const socketUrl = import.meta.env.MODE === 'development' 
      ? 'http://localhost:5001' 
      : window.location.origin;

    // Only connect if user.id is present and pass userId in query
    const socket = io(socketUrl, {
      query: { userId: user.id },
      transports: ['polling', 'websocket'],
      path: '/socket.io'
    });

    socket.emit('join_user_notifications', user.id);

    socket.on('new_message', (data) => {
      // data: { productId, senderId, text, senderName, productTitle }
      addMessage(data.productId, data.senderId, { text: data.text }, {
        buyerName: data.senderName,
        productTitle: data.productTitle
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.id, addMessage]);

  // Periodic unread count for buy requests
  useEffect(() => {
    if (!user?.id) return;
    fetchUnreadCount(user.id);
    fetchBuyerUnreadCount(user.id);
    const t = setInterval(() => {
      fetchUnreadCount(user.id);
      fetchBuyerUnreadCount(user.id);
    }, 60000);
    return () => clearInterval(t);
  }, [user?.id, fetchUnreadCount, fetchBuyerUnreadCount]);

  const navItems = [
    { id: 'home', label: 'Home', icon: FaHome },
    { id: 'products', label: 'Products', icon: FaBox },
    { id: 'events', label: 'Events', icon: FaCalendar },
    { id: 'sports', label: 'Sports', icon: FaTrophy },
  ];

  const handleLogout = async () => {
    await logout();
    window.location.reload();
  };

  const chatUnread = getUnreadCount();

  return (
    <>
      {/* <Navbar /> removed as requested */}
      <nav className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-gray-200 shadow-sm transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex justify-between items-center h-16">
            
            {/* Logo Section */}
            <div 
              className="flex items-center gap-2 cursor-pointer group"
              onClick={() => {
                const isAdmin = user?.role === 'admin' || user?.role === 'superadmin';
                onNavigate(isAdmin ? 'admin' : 'home');
              }}
            >
              <div className="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center text-white text-xl shadow-lg shadow-green-200 group-hover:scale-110 transition-transform">
                🎓
              </div>
              <h1 className="text-xl font-extrabold tracking-tight text-gray-900 group-hover:text-green-600 transition-colors">
                Campus<span className="text-green-600">Mart</span>
              </h1>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`relative flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                      isActive
                        ? 'bg-green-50 text-green-700'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <Icon className={`text-lg ${isActive ? 'text-green-600' : 'text-gray-400'}`} />
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-green-600 rounded-full"></span>
                    )}
                  </button>
                );
              })}

              <div className="h-6 w-px bg-gray-200 mx-2"></div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                {/* Chat Button */}
                <button
                  onClick={() => setChatListOpen(true)}
                  className={`relative p-2 rounded-xl transition-all duration-200 ${
                    chatListOpen ? 'bg-blue-50 text-blue-600' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  title="Messages"
                >
                  <FaComments className="text-2xl" />
                  {chatUnread > 0 && (
                    <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white animate-in fade-in zoom-in duration-300">
                      {chatUnread > 99 ? '99+' : chatUnread}
                    </span>
                  )}
                </button>

                {/* Reviews Button */}
                <button
                  onClick={() => onNavigate('myReviews')}
                  className={`p-2 rounded-xl transition-all duration-200 ${
                    currentPage === 'myReviews' ? 'bg-amber-50 text-amber-600' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  title="My Reviews"
                >
                  <FaStar className="text-2xl" />
                </button>
              </div>
            </div>

            {/* User Profile Section */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-3 pl-3 pr-2 py-1.5 rounded-full border border-gray-200 bg-gray-50 hover:bg-white hover:shadow-md transition-all duration-200"
                >
                  <div className="flex flex-col text-right items-end hidden sm:flex">
                    <span className="text-xs font-bold text-gray-900 leading-none">{user?.name}</span>
                    <span className="text-[10px] text-gray-500 mt-1">Student Account</span>
                  </div>
                  <div className="relative">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-green-600 to-emerald-400 flex items-center justify-center text-white font-bold text-xs ring-2 ring-white">
                      {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-3 w-3 items-center justify-center rounded-full bg-amber-500 ring-2 ring-white"></span>
                    )}
                  </div>
                  <FaChevronDown className={`text-[10px] text-gray-400 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {userMenuOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-10"
                      onClick={() => setUserMenuOpen(false)}
                    ></div>
                    <div className="absolute right-0 mt-2 w-64 origin-top-right rounded-2xl bg-white p-2 shadow-xl ring-1 ring-black ring-opacity-5 focus:outline-none z-20 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="px-3 py-2 mb-1">
                        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">Account</p>
                      </div>
                      {/* Notification Bell in User Menu */}
                      <div className="nav-notification-wrap" ref={bellRef} style={{marginBottom: '10px'}}>
                        <button className="nav-notification-bell" onClick={toggleNotifications} title="Notifications">
                          🔔
                          {notifUnreadCount > 0 && <span className="nav-notification-count">{notifUnreadCount}</span>}
                        </button>
                        {showNotifications && (
                          <div className="nav-notification-dropdown">
                            <div className="nav-notification-title">
                              {isAdminRole ? 'Student Requests' : 'My Event Notifications'}
                            </div>
                            {notifications.length === 0 ? (
                              <div className="nav-notification-empty">No updates yet.</div>
                            ) : (
                              <div className="nav-notification-list">
                                {notifications.map((item) => {
                                  // Fallback title for order notifications
                                  let displayTitle = item.title;
                                  if (!displayTitle) {
                                    if (item.type === 'order') displayTitle = 'Order Update';
                                    else if (item.type === 'request') displayTitle = 'Request Update';
                                    else if (item.type === 'registration') displayTitle = 'Registration Update';
                                    else displayTitle = 'Notification';
                                  }
                                  return (
                                    <button
                                      key={item.id}
                                      type="button"
                                      className={`nav-notification-card ${
                                        isAdminRole
                                          ? 'reply'
                                          : item.type === 'request'
                                          ? 'pending'
                                          : item.type === 'registration'
                                          ? 'registered'
                                          : item.type === 'order'
                                          ? 'accepted'
                                          : item.status === 'published'
                                          ? 'accepted'
                                          : 'declined'
                                      }`}
                                      onClick={() => handleNotificationClick(item)}
                                    >
                                      <div className="nav-notification-head">
                                        <strong>
                                          {isAdminRole
                                            ? item.type === 'event-edit-request'
                                              ? `${item.studentName || 'Student'} requested edit on ${item.eventName || item.title || 'event'}`
                                              : `${item.studentName || 'Student'} replied on ${item.itemName || item.title || 'item'}`
                                            : displayTitle}
                                        </strong>
                                      </div>
                                      <p className="nav-notification-msg">{item.message}</p>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => {
                          onNavigate('profile');
                          setUserMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        <FaUserCircle className="text-lg text-gray-400" />
                        <div className="flex flex-col items-start">
                          <span className="font-semibold">My Profile</span>
                          {(notifUnreadCount > 0 || buyerUnreadCount > 0) && (
                            <span className="text-[10px] text-amber-600 font-bold">
                              {notifUnreadCount > 0 && `${notifUnreadCount} new`}
                              {notifUnreadCount > 0 && buyerUnreadCount > 0 && ', '}
                              {buyerUnreadCount > 0 && `${buyerUnreadCount} order${buyerUnreadCount > 1 ? 's' : ''}`}
                            </span>
                          )}
                        </div>
                      </button>
                      <div className="my-1 h-px bg-gray-100"></div>
                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors font-semibold"
                      >
                        <FaSignOutAlt className="text-lg" />
                        Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

          </div>
        </div>
      </nav>

      {/* Chat List Panel */}
      <ChatList isOpen={chatListOpen} onClose={() => setChatListOpen(false)} />
    </>
  );
};

export default Navigation;
