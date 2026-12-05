import { TenantTopBar } from "@/components/TenantTopBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TenantTopBar />
      <main>{children}</main>
      <footer className="mx-auto max-w-[1280px] px-8 pb-10 text-center text-[13px] text-muted-foreground">
        HomeLedger · Scores use payment, care, stability, conduct, affordability, verification and ratings. No age, gender, religion or caste inputs.
      </footer>
    </>
  );
}
