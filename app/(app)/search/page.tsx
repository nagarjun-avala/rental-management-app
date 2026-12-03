import Link from "next/link";
import { Suspense } from "react";
import type { ListingDTO, Paginated } from "@/contracts";
import { ListingCard } from "@/components/ListingCard";
import { Empty, Loading, Page } from "@/components/ui";
import { serverGet } from "@/lib/server-api";
import { Filters } from "./Filters";
import { SortSelect } from "./SortSelect";

export const metadata = { title: "Find a home" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

async function SearchResults({ searchParams }: Props) {
  const sp = await searchParams;
  const params: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) params[k] = v;
  params.kind ??= "RENT";
  const res = await serverGet<Paginated<ListingDTO>>(`/listings?${new URLSearchParams(params)}`, 0);
  const page = Number(params.page ?? 1);
  const pageLink = (p: number) => `/search?${new URLSearchParams({ ...params, page: String(p) })}`;
  const what = params.kind === "SALE" ? "Homes for sale" : "Homes for rent";

  return (
    <Page>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="mb-1 font-display text-[32px] font-bold leading-tight">{what}{params.city ? ` in ${params.city}` : ""}</h1>
          <div className="text-muted">{res.ok ? `${res.data.total} ${res.data.total === 1 ? "home matches" : "homes match"}` : " "}</div>
        </div>
        <SortSelect params={params} />
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <aside className="min-w-0 flex-[0_1_280px]">
          <Filters params={params} />
        </aside>
        <section className="min-w-0 flex-[1_1_600px]">
          {!res.ok ? (
            <Empty>{res.status === 400 ? "Some filters look wrong. Adjust them and try again." : "Search is unavailable right now."}</Empty>
          ) : res.data.items.length ? (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-5">
              {res.data.items.map((l) => <ListingCard key={l.id} l={l} />)}
            </div>
          ) : (
            <Empty>No homes match these filters yet. Try a wider budget or remove a filter.</Empty>
          )}
          {res.ok && (page > 1 || page * res.data.pageSize < res.data.total) && (
            <div className="mt-6 flex justify-center gap-3">
              {page > 1 && <Link className="rounded-[10px] border border-line bg-surface px-4 py-2.5 font-semibold" href={pageLink(page - 1)}>Previous</Link>}
              {page * res.data.pageSize < res.data.total && <Link className="rounded-[10px] border border-line bg-surface px-4 py-2.5 font-semibold" href={pageLink(page + 1)}>Next</Link>}
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}

export default function SearchPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<Page><Loading /></Page>}>
      <SearchResults searchParams={searchParams} />
    </Suspense>
  );
}
