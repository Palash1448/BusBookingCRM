import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Ticket } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { getBookings, formatINR, type Booking } from "@/lib/bus-data";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/bookings")({
  head: () => ({ meta: [{ title: "My bookings — BuSBooking" }] }),
  component: BookingsPage,
});

function BookingsPage() {
  const { user } = useAuth();
  
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["bookings", user?.email],
    queryFn: () => user?.email ? getBookings(user.email) : Promise.resolve([]),
    enabled: !!user?.email
  });

  const loaded = !isLoading;

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="font-display text-3xl font-bold">My bookings</h1>
        <p className="mt-1 text-muted-foreground">All tickets you've booked on this device.</p>

        {loaded && bookings.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-medium">No bookings yet</p>
            <p className="text-sm text-muted-foreground">Find a bus and book your first trip.</p>
            <Button asChild className="mt-5"><Link to="/">Search buses</Link></Button>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {bookings.map((b) => (
              <Link
                key={b.pnr}
                to="/confirmation/$pnr"
                params={{ pnr: b.pnr }}
                className="block rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] transition hover:shadow-[var(--shadow-lift)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-display text-lg font-bold">{b.from} → {b.to}</div>
                    <div className="text-sm text-muted-foreground">
                      {b.operatorName} · {b.busType} · {b.departure}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">PNR</div>
                    <div className="font-mono text-sm font-semibold">{b.pnr}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">{new Date(b.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div>
                    <div className="font-display text-lg font-bold">{formatINR(b.totalAmount)}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
