import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Zap, Headset, Wallet } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SearchForm } from "@/components/search-form";
import heroImg from "@/assets/hero-bus.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BuSBooking — Book intercity bus tickets across India" },
      { name: "description", content: "Search, compare and book AC sleeper and seater bus tickets between cities. Live seat selection, secure checkout, instant PNR." },
      { property: "og:title", content: "BuSBooking — Bus tickets, simplified" },
      { property: "og:description", content: "Compare AC sleeper, Volvo and seater buses across 10+ cities. Live seat map, instant confirmation." },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <img src={heroImg} alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-br from-primary/85 via-primary/70 to-primary/40" />
        </div>

        <div className="mx-auto max-w-6xl px-4 pb-16 pt-20 md:pb-24 md:pt-28">
          <div className="max-w-2xl text-primary-foreground">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#d84e55] shadow-sm">
              <Zap className="h-3.5 w-3.5 fill-[#d84e55]/10" /> INDIA'S NO. 1 BUS TICKET PLATFORM
            </span>
            <h1 className="mt-5 font-sans text-4xl font-extrabold leading-[1.1] md:text-5xl tracking-tight text-white">
              India's No. 1 Online Bus Ticket Booking Site
            </h1>
            <p className="mt-4 max-w-xl text-base text-white/90 md:text-lg">
              Compare and book AC sleeper, Volvo, seater and luxury buses from over 3,000+ operators. Choose your seat with real-time maps.
            </p>
          </div>

          <div className="mt-10">
            <SearchForm />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-6 md:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-foreground">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20">
        <div className="rounded-3xl bg-primary p-8 text-primary-foreground md:p-12">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="font-display text-2xl font-bold md:text-3xl">Popular routes this week</h2>
              <p className="mt-1 text-sm text-primary-foreground/80">Tap a route to view live availability.</p>
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {POPULAR.map((r) => (
              <Link
                key={`${r.from}-${r.to}`}
                to="/search"
                search={{ from: r.from, to: r.to, date: new Date().toISOString().slice(0, 10) }}
                className="group flex items-center justify-between rounded-xl bg-primary-foreground/10 px-4 py-3 ring-1 ring-primary-foreground/15 transition hover:bg-primary-foreground/15"
              >
                <div>
                  <div className="text-sm font-semibold">{r.from} → {r.to}</div>
                  <div className="text-xs text-primary-foreground/70">from ₹{r.from_price}</div>
                </div>
                <span className="text-accent transition group-hover:translate-x-1">→</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

const FEATURES = [
  { icon: ShieldCheck, title: "Verified operators", body: "Only rated, licensed operators with real passenger reviews." },
  { icon: Wallet, title: "No hidden fees", body: "What you see is what you pay. Transparent breakdown at checkout." },
  { icon: Zap, title: "Live seat map", body: "Pick exactly the berth or seat you want — window, aisle, lower or upper." },
  { icon: Headset, title: "24x7 support", body: "Talk to a real human about cancellations, refunds or boarding." },
];

const POPULAR = [
  { from: "Bengaluru", to: "Mumbai", from_price: 1199 },
  { from: "Delhi", to: "Jaipur", from_price: 649 },
  { from: "Pune", to: "Goa", from_price: 899 },
  { from: "Hyderabad", to: "Chennai", from_price: 799 },
  { from: "Mumbai", to: "Ahmedabad", from_price: 749 },
  { from: "Chennai", to: "Kochi", from_price: 999 },
];
