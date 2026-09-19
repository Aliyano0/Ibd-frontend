import type { Metadata } from "next";
import AccountShell from "../_tabs/AccountShell";

// TODO: Cache Components adoption. Refactor this route so this opt-out can be removed.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
// export const instant = false;

export const metadata: Metadata = {
  title: "Account Settings — IBD Stationery",
  description: "Manage your account settings.",
};

export default function UserSettingsPage() {
  return <AccountShell />;
}
