import { useState, useEffect, useCallback } from 'react';
import { FaComments, FaTimes, FaCircle, FaSpinner } from 'react-icons/fa';
import { useChatStore } from '../store/chatStore';
import { useUserStore } from '../store/userStore';
import SellerChat from './SellerChat';
import axios from 'axios';

const CHAT_API = import.meta.env.MODE === 'development'
  ? 'http://localhost:5001/api/chat'
  : '/api/chat';

const ChatList = ({ isOpen, onClose }) => {
  const { user, userId } = useUserStore();
  const { markChatAsRead, getUnreadCount } = useChatStore();

  const [serverThreads, setServerThreads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedChat, setSelectedChat] = useState(null);
  const [showChatWindow, setShowChatWindow] = useState(false);

  // Fetch threads from the backend every time the panel opens
  const loadThreads = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const { data } = await axios.get(`${CHAT_API}/user-threads`, {
        params: { userId }
      });
      setServerThreads(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Failed to load seller threads:', e);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (isOpen) {
      loadThreads();
    }
  }, [isOpen, loadThreads]);

  const handleChatSelect = (chat) => {
    setSelectedChat(chat);
    setShowChatWindow(true);
    markChatAsRead(chat.productId, chat.peerUserId);
  };

  const handleCloseChat = () => {
    setShowChatWindow(false);
    setSelectedChat(null);
    // Refresh threads after chat closes so last message updates
    loadThreads();
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return date.toLocaleDateString();
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-end justify-end sm:items-center sm:justify-center sm:p-4 pointer-events-none">
        <button
          type="button"
          className="absolute inset-0 bg-black/40 pointer-events-auto sm:bg-black/30"
          onClick={onClose}
        />

        <div className="pointer-events-auto relative w-full sm:w-[480px] max-h-[85vh] h-[min(600px,85vh)] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-gray-200 flex flex-col m-0 sm:m-0">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-green-700 text-white rounded-t-2xl">
            <div className="flex items-center gap-3">
              <FaComments className="text-lg" />
              <div>
                <h2 className="font-bold text-base">Messages</h2>
                <p className="text-xs text-green-100">
                  {getUnreadCount() > 0 && `${getUnreadCount()} unread`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-green-800 transition"
              aria-label="Close chat list"
            >
              <FaTimes />
            </button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                <FaSpinner className="text-3xl mb-3 animate-spin text-green-500" />
                <p>Loading conversations…</p>
              </div>
            ) : serverThreads.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                <FaComments className="text-4xl mb-3 text-gray-300" />
                <p className="text-center px-4">No conversations yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {serverThreads.map((chat) => (
                  <button
                    key={`${chat.productId}-${chat.peerUserId}`}
                    onClick={() => handleChatSelect(chat)}
                    className="w-full px-4 py-3 hover:bg-gray-50 transition text-left flex items-start gap-3 group"
                  >
                    <div className="relative">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center shadow-sm">
                        <span className="text-green-700 font-semibold text-lg">
                          {chat.peerName?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-semibold text-gray-900 truncate flex items-center gap-2">
                          {chat.peerName || 'User'}
                          {chat.isSeller && <span className="text-[10px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider">Seller</span>}
                        </h3>
                        <span className="text-xs text-gray-500">
                          {formatTime(chat.lastAt)}
                        </span>
                      </div>

                      <p className="text-sm text-gray-600 truncate mb-1">
                        {chat.productTitle}
                      </p>

                      <p className="text-sm text-gray-500 truncate">
                        {chat.lastMessage || 'No messages yet'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Individual Chat Window */}
      {showChatWindow && selectedChat && (
        <SellerChat
          isOpen={showChatWindow}
          onClose={handleCloseChat}
          productId={selectedChat.productId}
          peerUserId={selectedChat.peerUserId}
          currentUserId={userId}
          productTitle={selectedChat.productTitle}
          chatHeading={selectedChat.isSeller ? `Chat with Seller` : `Chat with ${selectedChat.peerName || 'Buyer'}`}
          sellerId={selectedChat.isSeller ? selectedChat.peerUserId : userId}
          buyerName={selectedChat.isSeller ? user?.name : selectedChat.peerName}
        />
      )}
    </>
  );
};

export default ChatList;
