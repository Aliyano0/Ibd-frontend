import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Product, Review } from "@/types";
import type { User } from "@/types/api";
import { getCurrentUser } from "@/app/actions/auth";

// ── Types ──────────────────────────────────────────────────────
export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  avatar: string;
  isAdmin: boolean;
  /** Admin or moderator: may open the admin area */
  isStaff?: boolean;
  role?: string;
  googleId?: string | null;
}

// Matches PRD FR-ORDER-007 exactly
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export interface Order {
  id: string;
  date: string;
  status: OrderStatus;
  items: { name: string; qty: number; price: string }[];
  total: string;
}

export type InventoryProduct = Omit<Product, "details"> & {
  details: { label: string; value: string }[];
};

interface UserStore {
  profile: UserProfile | null;
  orders: Order[];
  inventory: InventoryProduct[];
  isHydrated: boolean;
  isLoggedIn: boolean;

  // Auth actions
  login: () => void;
  logout: () => void;
  loadUser: () => Promise<void>;
  updateFromApiUser: (apiUser: User) => void;

  // Profile actions
  updateProfile: (data: Partial<UserProfile>) => void;
  setHydrated: () => void;

  // Admin actions
  addProduct: (product: InventoryProduct) => void;
  updateProduct: (id: string, data: Partial<InventoryProduct>) => void;
  deleteProduct: (id: string) => void;
  toggleStock: (id: string) => void;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
}

// ── Mock orders — one per status for complete coverage ────────
const MOCK_ORDERS: Order[] = [
  {
    id: "IBD-2024-001",
    date: "12 May 2024",
    status: "DELIVERED",
    items: [
      { name: "Classic Pencil Set", qty: 2, price: "Rs. 500" },
      { name: "Spiral Notebook A5", qty: 1, price: "Rs. 320" },
    ],
    total: "Rs. 820",
  },
  {
    id: "IBD-2024-002",
    date: "28 May 2024",
    status: "SHIPPED",
    items: [{ name: "Watercolor Set 24pc", qty: 1, price: "Rs. 850" }],
    total: "Rs. 850",
  },
  {
    id: "IBD-2024-003",
    date: "04 Jun 2024",
    status: "PROCESSING",
    items: [
      { name: "Leather Journal A5",    qty: 1, price: "Rs. 950" },
      { name: "Calligraphy Pen Set",   qty: 1, price: "Rs. 890" },
    ],
    total: "Rs. 1840",
  },
  {
    id: "IBD-2024-004",
    date: "05 Jun 2024",
    status: "CONFIRMED",
    items: [{ name: "Dot Grid Notebook B5", qty: 2, price: "Rs. 980" }],
    total: "Rs. 980",
  },
  {
    id: "IBD-2024-005",
    date: "06 Jun 2024",
    status: "PENDING",
    items: [{ name: "Marker Set — 20 Colors", qty: 1, price: "Rs. 560" }],
    total: "Rs. 560",
  },
  {
    id: "IBD-2024-006",
    date: "01 May 2024",
    status: "CANCELLED",
    items: [{ name: "Acrylic Paint Set 12pc", qty: 1, price: "Rs. 720" }],
    total: "Rs. 720",
  },
  {
    id: "IBD-2024-007",
    date: "20 Apr 2024",
    status: "REFUNDED",
    items: [{ name: "Premium Fountain Pen", qty: 1, price: "Rs. 1200" }],
    total: "Rs. 1200",
  },
];

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      profile: null,
      orders: MOCK_ORDERS,
      inventory: [],
      isHydrated: false,
      isLoggedIn: false,

      login: () => set({ isLoggedIn: true }),
      logout: () => set({ isLoggedIn: false, profile: null }),

      // Load user from API
      loadUser: async () => {
        try {
          const response = await getCurrentUser();
          if (response.success && response.data) {
            get().updateFromApiUser(response.data);
            set({ isLoggedIn: true });
          } else {
            set({ isLoggedIn: false, profile: null });
          }
        } catch (error) {
          console.error('Failed to load user:', error);
          set({ isLoggedIn: false, profile: null });
        }
      },

      // Convert API user to profile format
      updateFromApiUser: (apiUser: User) => {
        set({
          profile: {
            name: apiUser.fullName,
            email: apiUser.email,
            phone: apiUser.phoneNumber || "",
            address: "", // Not in API response
            city: "", // Not in API response
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(apiUser.fullName)}&background=1e3a5f&color=fff`,
            isAdmin: apiUser.role === "ADMIN",
            isStaff: apiUser.role === "ADMIN" || apiUser.role === "MODERATOR",
            role: apiUser.role,
            googleId: (apiUser as any).googleId || null,
          },
        });
      },

      updateProfile: (data) =>
        set((state) => ({
          profile: state.profile ? { ...state.profile, ...data } : null
        })),

      setHydrated: () => set({ isHydrated: true }),

      addProduct: (product) =>
        set((state) => ({ inventory: [...state.inventory, product] })),

      updateProduct: (id, data) =>
        set((state) => ({
          inventory: state.inventory.map((p) =>
            p.id === id ? { ...p, ...data } : p
          ),
        })),

      deleteProduct: (id) =>
        set((state) => ({
          inventory: state.inventory.filter((p) => p.id !== id),
        })),

      toggleStock: (id) =>
        set((state) => ({
          inventory: state.inventory.map((p) =>
            p.id === id ? { ...p, inStock: !p.inStock } : p
          ),
        })),

      updateOrderStatus: (id, status) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === id ? { ...o, status } : o
          ),
        })),
    }),
    {
      name: "ibd-user",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        profile: state.profile,
        inventory: state.inventory,
        orders: state.orders,
        isLoggedIn: state.isLoggedIn,
      }),
      onRehydrateStorage: () => (state) => {
        // Just mark as hydrated - AuthSync component handles session sync
        state?.setHydrated();
      },
    }
  )
);