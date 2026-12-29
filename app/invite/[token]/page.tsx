import { Suspense } from "react";
import { InviteClaim } from "./InviteClaim";

export const metadata = { title: "Your lease invite" };

/** Public page an owner's invite link opens. Signing up (or in) from here adds the lease to the account. */
export default function Page({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense>
      <InviteClaim params={params} />
    </Suspense>
  );
}
