import Link from "next/link";
import { ButtonLink, Logo } from "@/components/common";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <Logo />
      <h1 className="font-display text-[32px] font-bold">Not found</h1>
      <p className="text-muted-foreground">This page or listing doesn&apos;t exist or is no longer available.</p>
      <ButtonLink href="/search" className="px-5">Find a home</ButtonLink>
    </div>
  );
}
