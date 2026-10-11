import { redirect } from "next/navigation";

/** /admin has no page of its own; the dashboard is the home of the admin area. */
export default function AdminIndexPage() {
  redirect("/admin/dashboard");
}
