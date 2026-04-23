import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useUserStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      userId: null,
      
      // Login user
      login: async (email, password) => {
        try {
          const response = await fetch("http://localhost:5001/api/auth/login", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ email, password }),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Login failed");
          }

          const isAdminRole = data.user.role === 'admin' || data.user.role === 'superadmin';
          set({ 
            user: data.user, 
            token: data.token, 
            isAuthenticated: true,
            isAdmin: isAdminRole,
            userId: data.user.id
          });

          return { success: true, user: data.user };
        } catch (error) {
          return { success: false, message: error.message };
        }
      },

      // Register user
      register: async (name, email, password, role) => {
        try {
          const response = await fetch("http://localhost:5001/api/auth/register", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ name, email, password, role }),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Registration failed");
          }

          return { success: true, message: data.message };
        } catch (error) {
          return { success: false, message: error.message };
        }
      },

      updateUser: (updatedUser) => {
        set({ user: updatedUser });
      },

      // Logout user
      logout: async () => {
        try {
          await fetch("http://localhost:5001/api/auth/logout", {
            method: "POST",
          });
        } catch (error) {
          console.error("Logout error:", error);
        } finally {
          set({ user: null, token: null, isAuthenticated: false, isAdmin: false, userId: null });
        }
      },

      // Initialize user from stored data
      initializeUser: () => {
        const state = get();
        if (state.user && state.user.id) {
          set({ userId: state.user.id });
        }
      },

      // Check if user is admin
      checkIsAdmin: () => {
        const state = get();
        return state.user?.role === "admin" || state.user?.role === "superadmin";
      },
    }),
    {
      name: "user-storage",
    }
  )
);
