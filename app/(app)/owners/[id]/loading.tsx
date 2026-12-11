import { Page } from "@/components/common";
import { CardSkeleton, ListingGridSkeleton, ProfileSkeleton } from "@/components/loading";

/** Owner profile placeholder: header, reviews and their homes. */
export default function Loading() {
  return (
    <Page>
      <ProfileSkeleton className="rounded-2xl shadow-card" />
      <CardSkeleton lines={4} className="rounded-2xl shadow-card" />
      <ListingGridSkeleton count={3} />
    </Page>
  );
}
