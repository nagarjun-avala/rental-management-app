"use client";
import { ButtonLink } from "./common";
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
            <ButtonLink href="/login" variant="ghost">Sign in</ButtonLink>
            <ButtonLink href="/register" className="px-5">Get started</ButtonLink>
          </div>
        ) : undefined
      }
    />
  );
}
