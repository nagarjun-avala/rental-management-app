import { Suspense } from "react";
import { TenantTopBar } from "@/components/TenantTopBar";
import { TopBarFallback } from "@/components/TopBar";

// cacheComponents is on: the top bar reads the URL (usePathname) and pages like /listings/[id]
// read params and fetch at request time, so each sits in its own <Suspense> boundary.
// The static shell (fallbacks + footer) is prerendered; the rest streams in.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<TopBarFallback role="Tenant" logoHref="/" />}>
        <TenantTopBar />
      </Suspense>
      <main>
        <Suspense fallback={<div className="p-10 text-center text-muted-foreground">Loading…</div>}>{children}</Suspense>
      </main>
      <footer className="mx-auto max-w-[1280px] px-8 pb-10 text-center text-[13px] text-muted-foreground">
        HomeLedger · Scores use payment, care, stability, conduct, affordability, verification and ratings. No age, gender, religion or caste inputs.
      </footer>
    </>
  );
}
