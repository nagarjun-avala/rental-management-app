import { Suspense } from "react";
import { ShellFooter, ShellGrid, SidebarFallback, TopbarFallback } from "@/components/Shell";
import { TenantSidebar, TenantTopbar } from "@/components/TenantShell";
import { ConsentGate } from "@/components/ConsentGate";
import { Page } from "@/components/common";
import { PageSkeleton } from "@/components/loading";

// cacheComponents is on: the sidebar and top bar read the URL (usePathname) and pages like
// /listings/[id] read params and fetch at request time, so each sits in its own <Suspense> boundary.
// The static shell (fallbacks + footer) is prerendered; the rest streams in.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ShellGrid>
      <Suspense fallback={<SidebarFallback role="Tenant" logoHref="/" />}>
        <TenantSidebar />
      </Suspense>
      <div className="flex min-w-0 flex-col">
        <Suspense fallback={<TopbarFallback />}>
          <TenantTopbar />
        </Suspense>
        <main className="flex-1">
          <Suspense fallback={<Page><PageSkeleton /></Page>}>{children}</Suspense>
        </main>
        <ShellFooter />
      </div>
      <ConsentGate />
    </ShellGrid>
  );
}
