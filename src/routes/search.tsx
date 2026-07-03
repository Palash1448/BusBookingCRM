import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Clock, Star, Wifi, Zap, ArrowRight, SlidersHorizontal } from "lucide-react";
import { z } from "zod";
import { SiteHeader } from "@/components/site-header";
import { SearchForm } from "@/components/search-form";
import {
  getSchedules, formatDuration, formatINR, type Schedule, type BusType,
} from "@/lib/bus-data";
import { Button } from "@/components/ui/button";

const searchSchema = z.object({
  from: z.string().default("Bengaluru"),
  to: z.string().default("Mumbai"),
  date: z.string().default(() => new Date().toISOString().slice(0, 10)),
});

export const Route = createFileRoute("/search")({
  validateSearch: (s) => searchSchema.parse(s),
  head: ({ match }) => {
    const s = match.search as z.infer<typeof searchSchema>;
    return {
      meta: [
        { title: `${s.from} → ${s.to} bus tickets · ${s.date} | BuSBooking` },
        { name: "description", content: `Compare available buses from ${s.from} to ${s.to} on ${s.date}.` },
      ],
    };
  },
  component: SearchPage,
});

type SortKey = "departure" | "price" | "duration" | "rating";

function SearchPage() {
  const { from, to, date } = Route.useSearch();
  const { data: all = [], isLoading } = useQuery({
    queryKey: ["schedules", from, to, date],
    queryFn: () => getSchedules(from, to, date)
  });

  const [busTypes, setBusTypes] = useState<Set<BusType>>(new Set());
  const [maxPrice, setMaxPrice] = useState(0);
  const [sort, setSort] = useState<SortKey>("departure");
  const [showFilters, setShowFilters] = useState(false);

  const priceCeil = useMemo(
    () => all.reduce((m, s) => Math.max(m, s.price), 0) || 3000,
    [all]
  );
  const effectiveMax = maxPrice || priceCeil;

  const filtered = useMemo(() => {
    let list = all.filter((s) => s.price <= effectiveMax);
    if (busTypes.size) list = list.filter((s) => busTypes.has(s.busType));
    list = [...list].sort((a, b) => {
      switch (sort) {
        case "price": return a.price - b.price;
        case "duration": return a.durationMin - b.durationMin;
        case "rating": return b.rating - a.rating;
        default: return a.departure.localeCompare(b.departure);
      }
    });
    return list;
  }, [all, busTypes, effectiveMax, sort]);

  const toggleType = (t: BusType) => {
    setBusTypes((prev) => {
      const next = new Set(prev);
      next.has(t) ? next.delete(t) : next.add(t);
      return next;
    });
  };

  const allTypes: BusType[] = ["AC Sleeper", "AC Seater", "Non-AC Sleeper", "Volvo Multi-Axle"];

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />

      <div className="border-b border-border bg-background">
        <div className="mx-auto max-w-6xl px-4 py-5">
          <SearchForm initial={{ from, to, date }} compact />
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[260px_1fr]">
        <aside className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] lg:sticky lg:top-20 lg:self-start">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="text-xs font-medium text-primary hover:underline lg:hidden"
            >
              {showFilters ? "Hide" : "Show"}
            </button>
          </div>

          <div className={`space-y-6 mt-6 ${showFilters ? "block" : "hidden"} lg:block`}>
            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bus type</h4>
              <div className="space-y-2">
                {allTypes.map((t) => (
                  <label key={t} className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={busTypes.has(t)}
                      onChange={() => toggleType(t)}
                      className="h-4 w-4 accent-primary"
                    />
                    {t}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Max price: {formatINR(effectiveMax)}
              </h4>
              <input
                type="range"
                min={500}
                max={priceCeil}
                step={50}
                value={effectiveMax}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>

            <button
              onClick={() => { setBusTypes(new Set()); setMaxPrice(0); }}
              className="text-xs font-medium text-primary hover:underline"
            >
              Clear all filters
            </button>
          </div>
        </aside>

        <main>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold">
                {from} <ArrowRight className="inline h-5 w-5 text-muted-foreground" /> {to}
              </h1>
              <p className="text-sm text-muted-foreground">
                {filtered.length} buses · {new Date(date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Sort</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="rounded-md border border-border bg-background px-3 py-1.5 font-medium"
              >
                <option value="departure">Departure time</option>
                <option value="price">Price: low to high</option>
                <option value="duration">Duration</option>
                <option value="rating">Rating</option>
              </select>
            </label>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">
              Loading schedules...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">
              No buses match your filters. Try widening the price or removing bus types.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((s) => <ScheduleCard key={s._id} s={s} />)}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function ScheduleCard({ s }: { s: Schedule }) {
  const available = s.totalSeats - s.bookedSeats.length;
  return (
    <article className="grid gap-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition hover:shadow-[var(--shadow-lift)] md:grid-cols-[1fr_auto]">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-display text-lg font-semibold">{s.operatorName}</h3>
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
            {s.busType}
          </span>
          <span className="flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
            <Star className="h-3 w-3 fill-current" /> {s.rating} <span className="text-success/70">({s.reviews})</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="font-display text-2xl font-bold tabular-nums">{s.departure}</div>
            <div className="text-xs text-muted-foreground">{s.from}</div>
          </div>
          <div className="flex flex-col items-center text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span className="mt-0.5 font-medium">{formatDuration(s.durationMin)}</span>
            <div className="mt-1 h-px w-16 bg-border" />
          </div>
          <div>
            <div className="font-display text-2xl font-bold tabular-nums">{s.arrival}</div>
            <div className="text-xs text-muted-foreground">{s.to}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {s.amenities.includes("WiFi") && <span className="inline-flex items-center gap-1"><Wifi className="h-3.5 w-3.5" /> WiFi</span>}
          {s.amenities.includes("Charging Point") && <span className="inline-flex items-center gap-1"><Zap className="h-3.5 w-3.5" /> Charging</span>}
          {s.amenities.slice(0, 2).map((a) => (
            !["WiFi", "Charging Point"].includes(a) && <span key={a}>· {a}</span>
          ))}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground pt-1 border-t border-border/40">
          <span>
            <span className="font-semibold text-foreground/80">Boarding:</span> {s.boardingPoints?.join(", ") || "Main Terminal"}
          </span>
          <span>
            <span className="font-semibold text-foreground/80">Dropping:</span> {s.droppingPoints?.join(", ") || "Central Station"}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-end justify-between gap-3 border-t border-border pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
        <div className="text-right">
          <div className="font-display text-2xl font-bold">{formatINR(s.price)}</div>
          <div className={`text-xs font-medium ${available < 10 ? "text-destructive" : "text-success"}`}>
            {available} seats left
          </div>
        </div>
        <Button asChild size="sm">
          <Link to="/booking/$scheduleId" params={{ scheduleId: s._id }}>Select seats</Link>
        </Button>
      </div>
    </article>
  );
}
