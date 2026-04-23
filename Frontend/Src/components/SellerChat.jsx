import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';
import { FaPaperPlane, FaTimes, FaImage, FaMicrophone, FaStop, FaTrash } from 'react-icons/fa';
import { useChatStore } from '../store/chatStore';
import { useUserStore } from '../store/userStore';

/** Direct connection to backend in dev; same-origin in production. */
function getSocketUrl() {
  if (typeof window === 'undefined') return '';
  if (import.meta.env.MODE === 'development') {
    return 'http://localhost:5001';
  }
  return window.location.origin;
}

/** Relative /api uses Vite proxy in dev; same-origin /api in production. */
const CHAT_HTTP = import.meta.env.MODE === 'development'
  ? 'http://localhost:5001/api/chat'
  : '/api/chat';

const SellerChat = ({
  isOpen,
  onClose,
  productId,
  peerUserId,
  currentUserId,
  productTitle,
  chatHeading = 'Chat with seller',
  sellerId,
  buyerName
}) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Voice Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);

  const listRef = useRef(null);
  const socketRef = useRef(null);
  const fileInputRef = useRef(null);
  const timerRef = useRef(null);
  const processedMessageIds = useRef(new Set());
  
  const { upsertChat, addMessage, markChatAsRead, setActiveChat, removeActiveChat } = useChatStore();
  const { user } = useUserStore();

  // Get buyer name - use provided name or fetch from user context
  const getBuyerName = () => {
    if (buyerName) return buyerName;
    if (user && String(user.id) === String(peerUserId)) return user.name;
    return 'Buyer';
  };


  useEffect(() => {
    if (!isOpen || !productId || !peerUserId || !currentUserId) {
      if (!currentUserId) {
        console.warn('SellerChat: currentUserId is missing, skipping socket connection.');
      }
      return undefined;
    }

    console.log('SellerChat: Connecting socket with userId:', currentUserId);
    setError('');
    const socket = io(getSocketUrl(), {
      query: { userId: currentUserId },
      transports: ['polling', 'websocket'],
      path: '/socket.io'
    });
    socketRef.current = socket;

    const loadHistory = async () => {
      try {
        const { data } = await axios.get(`${CHAT_HTTP}/history`, {
          params: { productId, peerUserId, userId: currentUserId }
        });
        setMessages(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error('Chat history error:', e);
        setError(e.response?.data?.message || 'Could not load messages.');
      }
    };

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
      setIsConnected(true);
      loadHistory();
      socket.emit('join_product_chat', { productId, peerUserId });

      // Determine who is buyer and who is seller
      // sellerId prop is always the product owner (passed from ProductDetail)
      const resolvedSellerId = sellerId || '';
      const resolvedBuyerId = resolvedSellerId && String(resolvedSellerId) !== String(currentUserId)
        ? currentUserId   // current user is the buyer
        : peerUserId;      // current user is the seller, peer is the buyer
      const resolvedBuyerName = resolvedBuyerId === currentUserId ? (user?.name || 'Buyer') : (buyerName || 'Buyer');

      console.log('Upserting chat:', { resolvedBuyerId, resolvedSellerId, resolvedBuyerName });
      upsertChat({
        productId,
        buyerId: resolvedBuyerId,
        sellerId: resolvedSellerId || (resolvedBuyerId === peerUserId ? currentUserId : peerUserId),
        buyerName: resolvedBuyerName,
        productTitle,
        lastMessage: null
      });

      setActiveChat(productId, peerUserId);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err);
      setIsConnected(false);
      setError('Connection failed. Please refresh.');
    });

    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('new_message', (msg) => {
      console.log('Received new_message:', msg);
      setMessages((prev) => {
        if (prev.some((m) => String(m._id) === String(msg._id))) return prev;
        return [...prev, msg];
      });
    });

    socket.on('chat_error', (payload) => {
      setError(payload?.message || 'Chat error');
    });

    return () => {
      socket.emit('leave_product_chat', { productId, peerUserId });
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      removeActiveChat(productId, peerUserId);
    };
  }, [isOpen, productId, peerUserId, currentUserId, upsertChat, setActiveChat, removeActiveChat, sellerId, buyerName, productTitle]);

  // Mark chat as read when opened
  useEffect(() => {
    if (isOpen && productId && peerUserId) {
      markChatAsRead(productId, peerUserId);
    }
  }, [isOpen, productId, peerUserId, markChatAsRead]);

  // Reset processed IDs when chat context changes
  useEffect(() => {
    processedMessageIds.current.clear();
  }, [productId, peerUserId]);

  // Sync messages to store when they change (avoiding setState during render)
  useEffect(() => {
    if (messages.length > 0 && productId && peerUserId) {
      const lastMessage = messages[messages.length - 1];
      const msgId = String(lastMessage._id);
      if (msgId && !processedMessageIds.current.has(msgId)) {
        processedMessageIds.current.add(msgId);
        addMessage(productId, peerUserId, lastMessage);
      }
    }
  }, [messages, productId, peerUserId, addMessage]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isRecording, audioUrl]);

  // Voice Recording Logic
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(t => t.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Mic access error:', err);
      setError('Could not access microphone.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const cancelRecording = () => {
    stopRecording();
    setAudioUrl(null);
    setAudioBlob(null);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const uploadFile = async (file, type) => {
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const { data } = await axios.post(`${CHAT_HTTP}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return data.fileUrl;
    } catch (err) {
      console.error('Upload error:', err);
      setError('File upload failed.');
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadFile(file, 'image');
    if (url) {
      socketRef.current.emit('send_message', {
        productId,
        peerUserId,
        messageType: 'image',
        fileUrl: url,
        text: ''
      });
    }
  };

  const handleSendVoice = async () => {
    if (!audioBlob) return;
    const url = await uploadFile(audioBlob, 'audio');
    if (url) {
      socketRef.current.emit('send_message', {
        productId,
        peerUserId,
        messageType: 'audio',
        fileUrl: url,
        text: ''
      });
      cancelRecording();
    }
  };

  const send = (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || !socketRef.current?.connected) {
      console.error('Cannot send - socket not connected:', socketRef.current?.connected);
      return;
    }
    console.log('Sending message:', { productId, peerUserId, text });
    socketRef.current.emit('send_message', {
      productId,
      peerUserId,
      text
    });
    setInput('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-end sm:items-center sm:justify-center sm:p-4 pointer-events-none">
      <button
        type="button"
        aria-label="Close chat overlay"
        className="absolute inset-0 bg-black/40 pointer-events-auto sm:bg-black/30"
        onClick={onClose}
      />
      <div
        className="pointer-events-auto relative w-full sm:w-[420px] max-h-[85vh] h-[min(560px,85vh)] bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-gray-200 flex flex-col m-0 sm:m-0"
        role="dialog"
        aria-labelledby="seller-chat-title"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-green-700 text-white rounded-t-2xl">
          <div>
            <h2 id="seller-chat-title" className="font-bold text-sm sm:text-base">
              {chatHeading}
            </h2>
            <p className="text-xs text-green-100 truncate max-w-[280px]">{productTitle}</p>
            <div className="flex items-center gap-1 mt-1">
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></span>
              <span className="text-xs">{isConnected ? 'Connected' : 'Disconnected'}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-green-800 transition"
            aria-label="Close chat"
          >
            <FaTimes />
          </button>
        </div>

        {error && (
          <div className="mx-3 mt-2 text-xs text-red-600 bg-red-50 px-2 py-1 rounded">{error}</div>
        )}

        <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-gray-50">
          {messages.length === 0 && !error && (
            <p className="text-center text-gray-500 text-sm py-8">No messages yet. Say hello!</p>
          )}
          {messages.map((m, idx) => {
            const mine = String(m.senderId) === String(currentUserId);
            const rowKey =
              m._id != null
                ? String(m._id)
                : `msg-${idx}-${m.senderId}-${m.createdAt ?? ''}-${(m.text || '').slice(0, 12)}`;
            return (
              <div key={rowKey} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                    mine ? 'bg-green-600 text-white rounded-br-md' : 'bg-white border border-gray-200 rounded-bl-md'
                  }`}
                >
                  {m.messageType === 'image' ? (
                    <div className="space-y-1">
                      <img 
                        src={`http://localhost:5001${m.fileUrl}`} 
                        alt="Shared image" 
                        className="max-w-full rounded-lg cursor-pointer hover:opacity-90 transition"
                        onClick={() => window.open(`http://localhost:5001${m.fileUrl}`, '_blank')}
                      />
                      {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                    </div>
                  ) : m.messageType === 'audio' ? (
                    <div className="py-1">
                      <audio controls className="max-w-full scale-90 origin-left">
                        <source src={`http://localhost:5001${m.fileUrl}`} type="audio/webm" />
                        Your browser does not support the audio element.
                      </audio>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  )}
                  <p
                    className={`text-[10px] mt-1 ${mine ? 'text-green-100' : 'text-gray-400'}`}
                  >
                    {m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-3 border-t border-gray-200 bg-white rounded-b-2xl">
          {audioUrl ? (
            <div className="flex items-center gap-3 bg-gray-50 p-2 rounded-lg mb-2 border border-gray-200 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex-1">
                <audio src={audioUrl} controls className="h-8 max-w-full" />
              </div>
              <button 
                type="button"
                onClick={handleSendVoice}
                disabled={isUploading}
                className="p-2 bg-green-600 text-white rounded-full hover:bg-green-700 disabled:opacity-50"
              >
                {isUploading ? <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full"></div> : <FaPaperPlane />}
              </button>
              <button 
                type="button" 
                onClick={cancelRecording}
                className="p-2 bg-red-100 text-red-600 rounded-full hover:bg-red-200"
              >
                <FaTrash />
              </button>
            </div>
          ) : isRecording ? (
            <div className="flex items-center gap-3 bg-red-50 p-2 rounded-lg mb-2 border border-red-100 animate-pulse">
              <div className="w-2 h-2 bg-red-600 rounded-full"></div>
              <span className="flex-1 text-sm font-medium text-red-700">Recording... {formatTime(recordingTime)}</span>
              <button 
                type="button" 
                onClick={stopRecording}
                className="p-2 bg-red-600 text-white rounded-full hover:bg-red-700"
              >
                <FaStop />
              </button>
            </div>
          ) : null}

          <form onSubmit={send} className="flex gap-2 items-center">
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={handleImageSelect}
            />
            <button 
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || isRecording}
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition disabled:opacity-30"
              title="Send image"
            >
              <FaImage size={20} />
            </button>
            
            <button 
              type="button"
              onClick={startRecording}
              disabled={isUploading || isRecording}
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition disabled:opacity-30"
              title="Record voice note"
            >
              <FaMicrophone size={20} />
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isRecording || audioUrl}
              placeholder="Type a message…"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none disabled:bg-gray-50"
              maxLength={2000}
            />
            <button
              type="submit"
              disabled={!input.trim() || isUploading || isRecording}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center min-w-[44px]"
              aria-label="Send"
            >
              {isUploading ? <div className="w-4 h-4 border-2 border-white border-t-transparent animate-spin rounded-full"></div> : <FaPaperPlane />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SellerChat;
