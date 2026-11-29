import type { Metadata } from "next";
import AccountShell from "../_tabs/AccountShell";

export const metadata: Metadata = {
  title: "My Addresses — IBD Stationery",
  description: "Manage your saved delivery addresses.",
};

/**
 * Spec 040 — the customer's saved address book. The default address is what
 * checkout preselects.
 */
export default function UserAddressesPage() {
  return <AccountShell />;
}
