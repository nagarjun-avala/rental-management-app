import { Suspense } from "react";
import { ReferenceConfirm } from "./ReferenceConfirm";

export const metadata = { title: "Confirm a reference" };

/** Public page a tenant's reference opens from the link the tenant sent them (Phase 5). No sign-in. */
export default function Page({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense>
      <ReferenceConfirm params={params} />
    </Suspense>
  );
}
