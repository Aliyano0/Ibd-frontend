import type { Metadata } from "next";
import ProfileClient from "../ProfileClient";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

export const metadata: Metadata = {
  title: "My Wishlist — IBD Stationery",
  description: "Products you have saved for later.",
};

export default function UserWishlistPage() {
  return <ProfileClient />;
}
