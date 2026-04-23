import { create } from 'zustand';

export const useChatStore = create((set, get) => ({
  // Map of { [productId_peerId]: chatObj }
  chats: {},
  // Set of active chat keys
  activeChats: new Set(),

  // Upsert a chat entry
  upsertChat: ({ productId, buyerId, sellerId, buyerName, productTitle, lastMessage }) => {
    const key = `${productId}_${buyerId}`;
    set((state) => ({
      chats: {
        ...state.chats,
        [key]: {
          ...(state.chats[key] || { unread: 0 }),
          productId,
          buyerId,
          sellerId,
          buyerName,
          productTitle,
          lastMessage: lastMessage ?? state.chats[key]?.lastMessage ?? null,
        }
      }
    }));
  },

  // Add a message - updates lastMessage and increments unread if not active
  addMessage: (productId, peerId, message, metadata = {}) => {
    const key = `${productId}_${peerId}`;
    const activeChats = get().activeChats;
    const isActive = activeChats.has(key);
    set((state) => {
      const existing = state.chats[key] || { unread: 0 };
      const displayMessage = message.messageType === 'image' ? '📸 Image' 
                          : message.messageType === 'audio' ? '🎤 Voice Note' 
                          : message.text;
      return {
        chats: {
          ...state.chats,
          [key]: {
            ...existing,
            productId,
            // peerId is always the person we are chatting with
            buyerId: metadata.buyerId || existing.buyerId || peerId,
            buyerName: metadata.buyerName || existing.buyerName || `User ${String(peerId).slice(-6)}`,
            productTitle: metadata.productTitle || existing.productTitle || 'Product Chat',
            lastMessage: displayMessage,
            unread: isActive ? 0 : (existing.unread || 0) + 1,
          }
        }
      };
    });
  },

  markChatAsRead: (productId, peerId) => {
    const key = `${productId}_${peerId}`;
    set((state) => ({
      chats: {
        ...state.chats,
        [key]: { ...(state.chats[key] || {}), unread: 0 }
      }
    }));
  },

  setActiveChat: (productId, peerId) => {
    const key = `${productId}_${peerId}`;
    set((state) => {
      const next = new Set(state.activeChats);
      next.add(key);
      return { activeChats: next };
    });
    // Also mark as read when activated
    get().markChatAsRead(productId, peerId);
  },

  removeActiveChat: (productId, peerId) => {
    const key = `${productId}_${peerId}`;
    set((state) => {
      const next = new Set(state.activeChats);
      next.delete(key);
      return { activeChats: next };
    });
  },

  incrementUnread: (productId, peerId, message) => {
    const key = `${productId}_${peerId}`;
    set((state) => {
      const existing = state.chats[key] || { unread: 0 };
      return {
        chats: {
          ...state.chats,
          [key]: { ...existing, unread: existing.unread + 1, lastMessage: message }
        }
      };
    });
  },

  getUnreadCount: () => {
    const chats = get().chats;
    return Object.values(chats).reduce((sum, c) => sum + (c.unread || 0), 0);
  },

  clearAll: () => set({ chats: {}, activeChats: new Set() }),
}));
