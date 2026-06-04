import type { Metadata } from "next";
import ProfileClient from "./ProfileClient";

export const metadata: Metadata = {
  title: "My Profile — IBD Stationery",
  description: "Manage your profile, orders, wishlist, and admin dashboard.",
};

export default function ProfilePage() {
  return <ProfileClient />;
}