import { DetailPageSkeleton } from "@/components/ui/skeleton";

// Shown inside the admin layout (sidebar and header stay put) while a section's code or data loads.
export default function Loading() {
  return <DetailPageSkeleton label="Loading" panels={[120, 300]} />;
}
