import { create } from "zustand";
import axios from "axios";

const API_BASE =
  import.meta.env.MODE === "development"
    ? "http://localhost:5001/api/buy-requests"
    : "/api/buy-requests";

export const useBuyRequestStore = create((set) => ({
  sellerRequests: [],
  buyerRequests: [],
  unreadCount: 0,
  buyerUnreadCount: 0,
  loading: false,
  error: null,

  fetchSellerRequests: async (sellerId) => {
    if (!sellerId) return;
    set({ loading: true, error: null });
    try {
      const encoded = encodeURIComponent(sellerId);
      const { data } = await axios.get(`${API_BASE}/seller/${encoded}`);
      set({ sellerRequests: data, loading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to load buyer requests",
        loading: false,
      });
      throw error;
    }
  },

  fetchUnreadCount: async (sellerId) => {
    if (!sellerId) return;
    try {
      const encoded = encodeURIComponent(sellerId);
      const { data } = await axios.get(`${API_BASE}/seller/${encoded}/unread-count`);
      set({ unreadCount: data?.count ?? 0 });
    } catch {
      set({ unreadCount: 0 });
    }
  },

  fetchBuyerUnreadCount: async (buyerId) => {
    if (!buyerId) return;
    try {
      const encoded = encodeURIComponent(buyerId);
      const { data } = await axios.get(`${API_BASE}/buyer/${encoded}/unread-count`);
      set({ buyerUnreadCount: data?.count ?? 0 });
    } catch {
      set({ buyerUnreadCount: 0 });
    }
  },

  fetchBuyerRequests: async (buyerId) => {
    if (!buyerId) return;
    set({ loading: true, error: null });
    try {
      const encoded = encodeURIComponent(buyerId);
      const { data } = await axios.get(`${API_BASE}/buyer/${encoded}`);
      set({ buyerRequests: data, loading: false });
    } catch (error) {
      set({
        error: error.response?.data?.message || "Failed to load your requests",
        loading: false,
      });
      throw error;
    }
  },

  createBuyRequest: async (payload) => {
    try {
      const { data } = await axios.post(API_BASE, payload);
      if (payload.buyerId) {
        await useBuyRequestStore.getState().fetchBuyerUnreadCount(payload.buyerId);
      }
      return data;
    } catch (error) {
      const msg = error.response?.data?.message || "Failed to submit request";
      throw new Error(msg);
    }
  },

  markRequestRead: async (requestId, sellerId) => {
    const { data } = await axios.patch(`${API_BASE}/${requestId}/read`, { sellerId });
    set((state) => ({
      sellerRequests: state.sellerRequests.map((r) =>
        String(r._id) === String(requestId) ? { ...r, ...data, readBySeller: true } : r
      ),
    }));
    await useBuyRequestStore.getState().fetchUnreadCount(sellerId);
    return data;
  },

  markAllRead: async (sellerId) => {
    if (!sellerId) return;
    const encoded = encodeURIComponent(sellerId);
    await axios.put(`${API_BASE}/seller/${encoded}/read-all`);
    await useBuyRequestStore.getState().fetchSellerRequests(sellerId);
    await useBuyRequestStore.getState().fetchUnreadCount(sellerId);
  },

  setPaymentDone: async (requestId, sellerId) => {
    const { data } = await axios.patch(`${API_BASE}/${requestId}/payment-done`, { sellerId });
    set((state) => ({
      sellerRequests: state.sellerRequests.map((r) =>
        String(r._id) === String(requestId) ? { ...r, ...data } : r
      ),
      buyerRequests: state.buyerRequests.map((r) =>
        String(r._id) === String(requestId) ? { ...r, ...data } : r
      ),
    }));
    await useBuyRequestStore.getState().fetchUnreadCount(sellerId);
    return data;
  },

  setHandoverDone: async (requestId, sellerId) => {
    const { data } = await axios.patch(`${API_BASE}/${requestId}/handover`, { sellerId });
    set((state) => ({
      sellerRequests: state.sellerRequests.map((r) =>
        String(r._id) === String(requestId) ? { ...r, ...data } : r
      ),
      buyerRequests: state.buyerRequests.map((r) =>
        String(r._id) === String(requestId) ? { ...r, ...data } : r
      ),
    }));
    await useBuyRequestStore.getState().fetchUnreadCount(sellerId);
    return data;
  },

  rejectRequest: async (requestId, sellerId) => {
    const { data } = await axios.patch(`${API_BASE}/${requestId}/reject`, { sellerId });
    set((state) => ({
      sellerRequests: state.sellerRequests.map((r) =>
        String(r._id) === String(requestId) ? { ...r, ...data } : r
      ),
      buyerRequests: state.buyerRequests.map((r) =>
        String(r._id) === String(requestId) ? { ...r, ...data } : r
      ),
    }));
    await useBuyRequestStore.getState().fetchUnreadCount(sellerId);
    return data;
  },

  deleteBuyRequest: async (requestId, sellerId) => {
    await axios.delete(`${API_BASE}/${requestId}`, { data: { sellerId } });
    set((state) => ({
      sellerRequests: state.sellerRequests.filter((r) => String(r._id) !== String(requestId)),
    }));
    await useBuyRequestStore.getState().fetchUnreadCount(sellerId);
  },

  deleteBuyerRequest: async (requestId, buyerId) => {
    const encodedBuyer = encodeURIComponent(buyerId);
    await axios.delete(`${API_BASE}/buyer/${encodedBuyer}/${requestId}`);
    set((state) => ({
      buyerRequests: state.buyerRequests.filter((r) => String(r._id) !== String(requestId)),
    }));
    await useBuyRequestStore.getState().fetchBuyerUnreadCount(buyerId);
  },
}));
