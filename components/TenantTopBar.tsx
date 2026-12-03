"use client";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { TopBar, type NavItem } from "./TopBar";

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", match: ["/leases"] },
  { href: "/search", label: "Find a home", match: ["/listings"] },
  { href: "/maintenance", label: "Maintenance" },
  { href: "/payments", label: "Payments" },
  { href: "/hometrust", label: "HomeTrust" },
];

export function TenantTopBar() {
  const { user, ready } = useAuth();
  const signedOut = ready && !user;
  return (
    <TopBar
      nav={signedOut ? [{ href: "/search", label: "Find a home", match: ["/listings"] }] : NAV}
      role="Tenant"
      logoHref={user ? "/dashboard" : "/"}
      right={
        signedOut ? (
          <div className="flex items-center gap-2.5">
            <Link href="/login" className="rounded-[10px] px-4 py-2.5 font-semibold">Sign in</Link>
            <Link href="/register" className="rounded-[10px] bg-primary px-5 py-2.5 font-semibold text-onprimary">Get started</Link>
          </div>
        ) : undefined
      }
    />
  );
}
