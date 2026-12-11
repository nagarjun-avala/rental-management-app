import { Page } from "@/components/common";
import { CardSkeleton, LinesSkeleton } from "@/components/loading";
import { Skeleton } from "@/components/ui/skeleton";

/** Listing page placeholder: photo, title and facts on the left, price and enquiry box on the right. */
export default function Loading() {
  return (
    <Page>
      <div className="flex flex-col gap-2.5" aria-busy aria-label="Loading home">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-8 w-96 max-w-full" />
        <Skeleton className="h-3.5 w-60" />
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[1_1_620px] flex-col gap-5">
          <Skeleton className="h-[clamp(220px,40vw,440px)] w-full rounded-2xl" />
          <CardSkeleton lines={4} className="rounded-2xl shadow-card" />
          <CardSkeleton lines={3} className="rounded-2xl shadow-card" />
        </div>
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-5">
          <CardSkeleton className="rounded-2xl shadow-card">
            <Skeleton className="mt-5 h-9 w-40" />
            <LinesSkeleton lines={3} className="mt-4" />
            <Skeleton className="mt-5 h-10 w-full rounded-lg" />
          </CardSkeleton>
          <CardSkeleton lines={3} className="rounded-2xl shadow-card" />
        </div>
      </div>
    </Page>
  );
}
