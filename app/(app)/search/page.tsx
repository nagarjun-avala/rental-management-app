import { Suspense } from "react";
import type { ListingDTO, Paginated } from "@/contracts";
import { ListingCard } from "@/components/ListingCard";
import { ButtonLink, Empty, Page, PageTitle } from "@/components/common";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { serverGet } from "@/lib/server-api";
import { Filters } from "./Filters";
import { SortSelect } from "./SortSelect";
import { CardSkeleton, FormSkeleton, ListingGridSkeleton } from "@/components/loading";

export const metadata = { title: "Find a home" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// cacheComponents is on: the search params and the listings fetch are request-time data, so they sit behind
// a <Suspense> inside the page. The layout's boundary alone doesn't count for client navigations, and Next
// reports "uncached data ... outside of <Suspense>" in dev without this.
export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <Page>
          <PageTitle eyebrow="Find a home" title="Homes for rent" sub="Finding homes…" />
          <div className="flex flex-wrap items-start gap-6">
            <aside className="min-w-0 flex-[0_1_280px]">
              <CardSkeleton className="rounded-2xl shadow-card">
                <FormSkeleton fields={4} className="mt-5" />
              </CardSkeleton>
            </aside>
            <section className="min-w-0 flex-[1_1_600px]">
              <ListingGridSkeleton count={6} />
            </section>
          </div>
        </Page>
      }
    >
      <SearchResults searchParams={searchParams} />
    </Suspense>
  );
}

async function SearchResults({ searchParams }: { searchParams: SearchParams }) {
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
      <PageTitle
        eyebrow="Find a home"
        title={`${what}${params.city ? ` in ${params.city}` : ""}`}
        sub={res.ok ? `${res.data.total} ${res.data.total === 1 ? "home matches" : "homes match"}` : " "}
        action={<SortSelect params={params} />}
      />
      <div className="flex flex-wrap items-start gap-6">
        <aside className="min-w-0 flex-[0_1_280px]">
          <Filters params={params} />
        </aside>
        <section className="min-w-0 flex-[1_1_600px]">
          {!res.ok ? (
            <Empty>{res.status === 400 ? "Some filters look wrong. Adjust them and try again." : "Search is unavailable right now."}</Empty>
          ) : res.data.items.length ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-5">
              {res.data.items.map((l) => <ListingCard key={l.id} l={l} />)}
            </div>
          ) : (
            <Empty>No homes match these filters yet. Try a wider budget or remove a filter.</Empty>
          )}
          {res.ok && (page > 1 || page * res.data.pageSize < res.data.total) && (
            <div className="mt-6 flex justify-center gap-3">
              {page > 1 && <ButtonLink variant="outline" className="bg-card" href={pageLink(page - 1)}><ChevronLeftIcon /> Previous</ButtonLink>}
              {page * res.data.pageSize < res.data.total && <ButtonLink variant="outline" className="bg-card" href={pageLink(page + 1)}>Next <ChevronRightIcon /></ButtonLink>}
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}
