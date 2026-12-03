import Link from "next/link";
import { Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <Logo />
      <h1 className="font-display text-[32px] font-bold">Not found</h1>
      <p className="text-muted">This page or listing doesn&apos;t exist or is no longer available.</p>
      <Link href="/search" className="rounded-[10px] bg-primary px-5 py-2.5 font-semibold text-onprimary">Find a home</Link>
    </div>
  );
}
