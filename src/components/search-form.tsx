import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeftRight, Calendar as CalendarIcon, MapPin, Search } from "lucide-react";
import { CITIES } from "@/lib/bus-data";
import { Button } from "@/components/ui/button";

interface Props {
  initial?: { from?: string; to?: string; date?: string };
  compact?: boolean;
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function SearchForm({ initial, compact }: Props) {
  const navigate = useNavigate();
  const [from, setFrom] = useState(initial?.from ?? "Bengaluru");
  const [to, setTo] = useState(initial?.to ?? "Mumbai");
  const [date, setDate] = useState(initial?.date ?? todayISO());

  const swap = () => { setFrom(to); setTo(from); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from || !to || from === to) return;
    navigate({ to: "/search", search: { from, to, date } });
  };

  return (
    <form
      onSubmit={submit}
      className={`grid gap-3 rounded-2xl bg-card p-4 shadow-[var(--shadow-lift)] ring-1 ring-border md:grid-cols-[1fr_auto_1fr_1fr_auto] md:items-end ${
        compact ? "" : "md:p-5"
      }`}
    >
      <Field label="From" icon={<MapPin className="h-4 w-4" />}>
        <CitySelect value={from} onChange={setFrom} />
      </Field>

      <button
        type="button"
        onClick={swap}
        aria-label="Swap source and destination"
        className="mx-auto flex h-10 w-10 z-10 -my-3 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition hover:text-primary md:my-0"
      >
        <ArrowLeftRight className="h-4 w-4 rotate-90 md:rotate-0" />
      </button>

      <Field label="To" icon={<MapPin className="h-4 w-4" />}>
        <CitySelect value={to} onChange={setTo} exclude={from} />
      </Field>

      <Field label="Date" icon={<CalendarIcon className="h-4 w-4" />}>
        <input
          type="date"
          min={todayISO()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-10 w-full bg-transparent text-base font-medium text-foreground outline-none"
        />
      </Field>

      <Button type="submit" size="lg" variant="default" className="h-12 gap-2">
        <Search className="h-4 w-4" /> Search buses
      </Button>
    </form>
  );
}

function Field({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 rounded-xl border border-border bg-background px-4 py-2.5 transition focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
      <span className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {icon} {label}
      </span>
      {children}
    </label>
  );
}

function CitySelect({ value, onChange, exclude }: { value: string; onChange: (v: string) => void; exclude?: string }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full cursor-pointer appearance-none bg-transparent text-base font-semibold text-foreground outline-none"
    >
      {CITIES.filter((c) => c !== exclude).map((c) => (
        <option key={c} value={c}>{c}</option>
      ))}
    </select>
  );
}
