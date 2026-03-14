import { LoadingSkeleton } from "@/components/app/loading-skeleton";

export default function AuthenticatedLoading() {
  return (
    <div className="space-y-6">
      <LoadingSkeleton rows={3} />
      <LoadingSkeleton rows={5} />
    </div>
  );
}
