import type { Metadata } from "next";

export const metadata: Metadata = {
  // Nested under /admin/products, whose own title resets the root template, so the full title is given here
  title: { absolute: "Edit product — Admin | Iqbal Book Depot" },
  robots: { index: false, follow: false },
};

export default function AdminSectionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
