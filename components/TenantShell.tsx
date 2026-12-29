"use client";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { BadgeCheckIcon, FileTextIcon, MessageSquareIcon, StarIcon, HomeIcon, SearchIcon, ShieldCheckIcon, WalletIcon, WrenchIcon } from "lucide-react";
import { ButtonLink } from "./common";
import { useAuth } from "@/lib/auth";
import { useMyScore } from "@/lib/scores";
import { UnreadBadge } from "./messages";
import { SideCard, Sidebar, Topbar, type NavItem } from "./Shell";

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: <HomeIcon /> },
  { href: "/search", label: "Find a home", icon: <SearchIcon />, match: ["/listings"] },
  { href: "/messages", label: "Messages", icon: <MessageSquareIcon />, badge: <UnreadBadge /> },
  { href: "/maintenance", label: "Maintenance", icon: <WrenchIcon /> },
  { href: "/payments", label: "Payments", icon: <WalletIcon /> },
  { href: "/hometrust", label: "HomeTrust", icon: <ShieldCheckIcon /> },
  { href: "/leases", label: "Lease", icon: <FileTextIcon /> },
  { href: "/reviews", label: "Reviews", icon: <StarIcon /> },
  { href: "/verification", label: "Verification", icon: <BadgeCheckIcon /> },
];
const PUBLIC_NAV: NavItem[] = [{ href: "/search", label: "Find a home", icon: <SearchIcon />, match: ["/listings"] }];

function useTenantNav() {
  const { user, ready } = useAuth();
  const signedOut = ready && !user;
  return { signedOut, nav: signedOut ? PUBLIC_NAV : NAV, logoHref: user ? "/dashboard" : "/" };
}

/** The sidebar's HomeTrust card: the tenant's live score and band. */
function ScoreCard() {
  const s = useMyScore().data;
  return <SideCard href="/hometrust" icon={<ShieldCheckIcon />} title={s ? `HomeTrust ${s.score}` : "HomeTrust"} sub={s ? `${s.band}${s.lowConfidence ? " · building history" : ""}` : "Your rental score"} />;
}
const scoreCard = <ScoreCard />;

export function TenantSidebar() {
  const { nav, logoHref, signedOut } = useTenantNav();
  return <Sidebar nav={nav} role="Tenant" logoHref={logoHref} card={signedOut ? undefined : scoreCard} />;
}

/** Top bar search: jumps to Find a home filtered by city or area. */
function SearchBox() {
  const router = useRouter();
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    router.push(q ? `/search?${new URLSearchParams({ city: q })}` : "/search");
  }
  return (
    <form role="search" onSubmit={submit} className="hidden h-[42px] w-full max-w-[420px] items-center gap-2.5 rounded-[10px] bg-background px-3.5 text-muted-foreground md:flex dark:bg-[#161c44]">
      <SearchIcon className="size-4 shrink-0" />
      <input name="q" aria-label="Search homes by city or area" placeholder="Search homes by city or area…" className="h-full min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
    </form>
  );
}

export function TenantTopbar() {
  const { nav, logoHref, signedOut } = useTenantNav();
  return (
    <Topbar
      nav={nav}
      role="Tenant"
      logoHref={logoHref}
      card={signedOut ? undefined : scoreCard}
      search={<SearchBox />}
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
