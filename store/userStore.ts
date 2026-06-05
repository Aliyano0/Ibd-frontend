import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Product, Review } from "@/types";

// ── Types ──────────────────────────────────────────────────────
export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  avatar: string;
  isAdmin: boolean;
}

export interface Order {
  id: string;
  date: string;
  status: "Processing" | "Shipped" | "Delivered" | "Cancelled";
  items: { name: string; qty: number; price: string }[];
  total: string;
}

export type InventoryProduct = Omit<Product, "reviews" | "details"> & {
  reviews: Review[] | [];
  details: { label: string; value: string }[];
};

interface UserStore {
  profile: UserProfile;
  orders: Order[];
  inventory: InventoryProduct[];
  isHydrated: boolean;

  // Profile actions
  updateProfile: (data: Partial<UserProfile>) => void;
  setHydrated: () => void;

  // Admin actions
  addProduct: (product: InventoryProduct) => void;
  updateProduct: (id: number, data: Partial<InventoryProduct>) => void;
  deleteProduct: (id: number) => void;
  toggleStock: (id: number) => void;
  updateOrderStatus: (id: string, status: Order["status"]) => void;
}

// ── Mock orders ───────────────────────────────────────────────
const MOCK_ORDERS: Order[] = [
  {
    id: "IBD-2024-001",
    date: "12 May 2024",
    status: "Delivered",
    items: [
      { name: "Classic Pencil Set", qty: 2, price: "Rs. 500" },
      { name: "Spiral Notebook A5", qty: 1, price: "Rs. 320" },
    ],
    total: "Rs. 820",
  },
  {
    id: "IBD-2024-002",
    date: "28 May 2024",
    status: "Shipped",
    items: [
      { name: "Watercolor Set 24pc", qty: 1, price: "Rs. 850" },
    ],
    total: "Rs. 850",
  },
  {
    id: "IBD-2024-003",
    date: "04 Jun 2024",
    status: "Processing",
    items: [
      { name: "Leather Journal A5", qty: 1, price: "Rs. 950" },
      { name: "Calligraphy Pen Set", qty: 1, price: "Rs. 890" },
    ],
    total: "Rs. 1840",
  },
];

export const useUserStore = create<UserStore>()(
  persist(
    (set, get) => ({
      profile: {
        name: "Ayesha Khan",
        email: "ayesha@example.com",
        phone: "+92 300 123 4567",
        address: "Shop 12, Craft Lane, Clifton",
        city: "Karachi",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&crop=face",
        isAdmin: true,
      },
      orders: MOCK_ORDERS,
      inventory: [],
      isHydrated: false,

      updateProfile: (data) =>
        set((state) => ({ profile: { ...state.profile, ...data } })),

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
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    }
  )
);