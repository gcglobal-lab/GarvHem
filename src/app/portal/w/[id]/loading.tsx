import { Skeleton } from "@/components/ui/misc";

export default function Loading() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading">
      {["a", "b", "c", "d"].map((k) => (
        <Skeleton key={k} className="h-28 rounded-card" />
      ))}
    </div>
  );
}
