import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, CreditCard, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SeatMap } from "@/components/seat-map";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  getScheduleById, formatINR, formatDuration, saveBooking,
  type Passenger, type Schedule,
} from "@/lib/bus-data";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/booking/$scheduleId")({
  head: () => ({ meta: [{ title: "Book your seats — BuSBooking" }] }),
  component: BookingPage,
});


type Step = "seats" | "details" | "payment";

function BookingPage() {
  const { scheduleId } = Route.useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const { data: schedule, isLoading } = useQuery({
    queryKey: ["schedule", scheduleId],
    queryFn: () => getScheduleById(scheduleId)
  });

  const [step, setStep] = useState<Step>("seats");
  const [selected, setSelected] = useState<string[]>([]);
  const [boardingPoint, setBoardingPoint] = useState("");
  const [droppingPoint, setDroppingPoint] = useState("");
  const [passengers, setPassengers] = useState<Record<string, Passenger>>({});
  const [contact, setContact] = useState({ 
    email: "", 
    phone: "" 
  });
  const [submitting, setSubmitting] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="mx-auto max-w-md p-12 text-center">
          <p className="text-muted-foreground">Loading schedule...</p>
        </div>
      </div>
    );
  }

  if (!schedule) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="mx-auto max-w-md p-12 text-center">
          <h1 className="font-display text-2xl font-bold">Schedule not found</h1>
          <p className="mt-2 text-muted-foreground">This booking link is invalid or expired.</p>
          <Button asChild className="mt-6"><Link to="/">Back to search</Link></Button>
        </div>
      </div>
    );
  }

  const sleeper = schedule.busType.includes("Sleeper");
  const total = selected.length * schedule.price;
  const fees = Math.round(total * 0.05);
  const grand = total + fees;

  const toggleSeat = (seat: string) => {
    setSelected((prev) => {
      if (prev.includes(seat)) {
        const next = prev.filter((s) => s !== seat);
        setPassengers((p) => { const c = { ...p }; delete c[seat]; return c; });
        return next;
      }
      return [...prev, seat];
    });
  };

  const passengersComplete =
    selected.length > 0 &&
    selected.every((s) => {
      const p = passengers[s];
      return p && p.name.trim() && p.age > 0 && p.gender;
    }) &&
    /\S+@\S+\.\S+/.test(contact.email) &&
    contact.phone.length >= 10 &&
    boardingPoint &&
    droppingPoint;

  const confirmBooking = async () => {
    if (!passengersComplete) return;
    setSubmitting(true);
    try {
      const booking = await saveBooking({
        scheduleId: schedule._id,
        passengers: selected.map((s) => ({ ...passengers[s], seat: s })),
        contactEmail: contact.email,
        contactPhone: contact.phone,
        boardingPoint,
        droppingPoint,
        username: user?.username,
      });
      navigate({ to: "/confirmation/$pnr", params: { pnr: booking.pnr } });
    } catch (e) {
      console.error("Booking failed", e);
      setSubmitting(false);
    }
  };

  const handleContinueToDetails = () => {
    if (!user || !user.isProfileComplete) {
      navigate({ to: "/login", search: { redirect: window.location.pathname } });
    } else {
      if (!contact.email || !contact.phone) {
        setContact({
          email: contact.email || "",
          phone: contact.phone || ""
        });
      }
      setStep("details");
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />

      <div className="mx-auto max-w-6xl px-4 py-6">
        <Link to="/search" search={{ from: schedule.from, to: schedule.to, date: schedule.date }} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to results
        </Link>

        <div className="mt-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl font-bold">{schedule.operatorName} <span className="text-muted-foreground">·</span> {schedule.busType}</h1>
              <p className="text-sm text-muted-foreground">
                {schedule.from} → {schedule.to} · {schedule.departure} – {schedule.arrival} ({formatDuration(schedule.durationMin)})
              </p>
            </div>
            <Stepper step={step} />
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {step === "seats" && (
              <Section title="Select your seats" subtitle="Up to 6 seats per booking">
                <SeatMap
                  totalSeats={schedule.totalSeats}
                  sleeper={sleeper}
                  bookedSeats={schedule.bookedSeats}
                  selected={selected}
                  onToggle={toggleSeat}
                />
              </Section>
            )}

            {step === "details" && (
              <>
                <Section title="Passenger details">
                  <div className="space-y-3">
                    {selected.map((seat) => (
                      <PassengerRow
                        key={seat}
                        seat={seat}
                        value={passengers[seat]}
                        onChange={(p) => setPassengers((prev) => ({ ...prev, [seat]: { ...p, seat } }))}
                      />
                    ))}
                  </div>
                </Section>

                <Section title="Contact details" subtitle="Ticket and updates will be sent here">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input label="Email" type="email" value={contact.email} onChange={(v) => setContact((c) => ({ ...c, email: v }))} />
                    <Input label="Mobile" type="tel" value={contact.phone} onChange={(v) => setContact((c) => ({ ...c, phone: v.replace(/\D/g, "").slice(0, 10) }))} />
                  </div>
                </Section>

                <Section title="Boarding point" icon={<MapPin className="h-4 w-4" />}>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(schedule.boardingPoints || []).map((b) => (
                      <label key={b} className={`cursor-pointer rounded-lg border p-3 text-sm transition ${boardingPoint === b ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-primary/60"}`}>
                        <input type="radio" name="bp" value={b} checked={boardingPoint === b} onChange={() => setBoardingPoint(b)} className="hidden" />
                        {b}
                      </label>
                    ))}
                  </div>
                </Section>

                <Section title="Dropping point" icon={<MapPin className="h-4 w-4" />}>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(schedule.droppingPoints || []).map((d) => (
                      <label key={d} className={`cursor-pointer rounded-lg border p-3 text-sm transition ${droppingPoint === d ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-primary/60"}`}>
                        <input type="radio" name="dp" value={d} checked={droppingPoint === d} onChange={() => setDroppingPoint(d)} className="hidden" />
                        {d}
                      </label>
                    ))}
                  </div>
                </Section>
              </>
            )}

            {step === "payment" && (
              <Section title="Payment" icon={<CreditCard className="h-4 w-4" />} subtitle="This is a demo. No card is charged.">
                <div className="space-y-3 rounded-xl border border-dashed border-border bg-muted/40 p-5 text-sm">
                  <p className="text-muted-foreground">
                    In production, this step would launch Razorpay/Stripe checkout. For now, confirm to generate a mock PNR.
                  </p>
                  <Button onClick={confirmBooking} disabled={submitting} size="lg" className="w-full">
                    {submitting ? "Processing…" : `Pay ${formatINR(grand)} & confirm`}
                  </Button>
                </div>
              </Section>
            )}
          </div>

          {/* Summary sidebar */}
          <aside className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)] lg:sticky lg:top-20 lg:self-start">
            <h3 className="font-display text-base font-semibold">Trip summary</h3>
            <dl className="space-y-2 text-sm">
              <Row label="Seats" value={selected.length ? selected.join(", ") : "None selected"} />
              <Row label="Fare" value={formatINR(total)} />
              <Row label="Taxes & fees" value={formatINR(fees)} />
              <div className="my-2 border-t border-border" />
              <Row label={<span className="font-semibold text-foreground">Total</span>} value={<span className="font-display text-lg font-bold">{formatINR(grand)}</span>} />
            </dl>

            <div className="flex flex-col gap-2 pt-2">
              {step === "seats" && (
                <Button disabled={!selected.length} onClick={handleContinueToDetails} size="lg">
                  Continue ({selected.length})
                </Button>
              )}
              {step === "details" && (
                <>
                  <Button disabled={!passengersComplete} onClick={() => setStep("payment")} size="lg">
                    Proceed to payment
                  </Button>
                  <Button variant="ghost" onClick={() => setStep("seats")}>Back to seats</Button>
                </>
              )}
              {step === "payment" && (
                <Button variant="ghost" onClick={() => setStep("details")}>Back</Button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Stepper({ step }: { step: Step }) {
  const steps: { id: Step; label: string }[] = [
    { id: "seats", label: "Seats" },
    { id: "details", label: "Details" },
    { id: "payment", label: "Payment" },
  ];
  const idx = steps.findIndex((s) => s.id === step);
  return (
    <ol className="flex items-center gap-2 text-xs font-medium">
      {steps.map((s, i) => (
        <li key={s.id} className="flex items-center gap-2">
          <span className={`flex h-6 w-6 items-center justify-center rounded-full ${i <= idx ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
            {i < idx ? <Check className="h-3.5 w-3.5" /> : i + 1}
          </span>
          <span className={i <= idx ? "text-foreground" : "text-muted-foreground"}>{s.label}</span>
          {i < steps.length - 1 && <span className="text-muted-foreground/50">→</span>}
        </li>
      ))}
    </ol>
  );
}

function Section({ title, subtitle, icon, children }: { title: string; subtitle?: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <header className="mb-4">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">{icon}{title}</h2>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </header>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right text-foreground">{value}</dd>
    </div>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
      />
    </label>
  );
}

function PassengerRow({ seat, value, onChange }: { seat: string; value?: Passenger; onChange: (p: Passenger) => void }) {
  const p = value ?? { name: "", age: 0, gender: "Male" as const, seat };
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-3 sm:grid sm:grid-cols-[60px_1fr_80px_120px] sm:items-end">
      <div className="flex gap-3 sm:col-span-2 sm:contents">
        <div className="flex h-10 w-16 shrink-0 items-center justify-center rounded-md bg-primary/10 font-semibold text-primary sm:w-auto">{seat}</div>
        <div className="flex-1 sm:w-auto">
          <Input label="Full name" value={p.name} onChange={(v) => onChange({ ...p, name: v })} />
        </div>
      </div>
      <div className="flex gap-3 sm:col-span-2 sm:contents">
        <div className="flex-1 sm:w-auto">
          <Input label="Age" type="number" value={p.age ? String(p.age) : ""} onChange={(v) => onChange({ ...p, age: Number(v) })} />
        </div>
        <div className="flex-1 sm:w-auto">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Gender</span>
            <select
              value={p.gender}
              onChange={(e) => onChange({ ...p, gender: e.target.value as Passenger["gender"] })}
              className="h-10 w-full rounded-md border border-border bg-background px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
            >
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}
