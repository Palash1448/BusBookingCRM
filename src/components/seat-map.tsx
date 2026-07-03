import { generateSeatIds } from "@/lib/bus-data";

interface Props {
  totalSeats: number;
  sleeper: boolean;
  bookedSeats: string[];
  selected: string[];
  onToggle: (seat: string) => void;
  maxSelect?: number;
}

export function SeatMap({ totalSeats, sleeper, bookedSeats, selected, onToggle, maxSelect = 6 }: Props) {
  const allSeats = generateSeatIds(totalSeats, sleeper);
  const lower = sleeper ? allSeats.filter((s) => s.startsWith("L")) : allSeats;
  const upper = sleeper ? allSeats.filter((s) => s.startsWith("U")) : [];

  const handleClick = (seat: string) => {
    if (bookedSeats.includes(seat)) return;
    if (!selected.includes(seat) && selected.length >= maxSelect) return;
    onToggle(seat);
  };

  return (
    <div className="space-y-6">
      {sleeper ? (
        <>
          <Deck title="Lower Deck" seats={lower} bookedSeats={bookedSeats} selected={selected} onClick={handleClick} sleeper />
          <Deck title="Upper Deck" seats={upper} bookedSeats={bookedSeats} selected={selected} onClick={handleClick} sleeper />
        </>
      ) : (
        <Deck title="Seater" seats={lower} bookedSeats={bookedSeats} selected={selected} onClick={handleClick} />
      )}
      <Legend />
    </div>
  );
}

function Deck({
  title, seats, bookedSeats, selected, onClick, sleeper,
}: {
  title: string;
  seats: string[];
  bookedSeats: string[];
  selected: string[];
  onClick: (s: string) => void;
  sleeper?: boolean;
}) {
  // Layout: sleeper = 2 single (left) + aisle + 1 double (right) per row, ~6 rows
  // Seater = 2 + aisle + 2, 10 rows
  const cols = sleeper ? 3 : 4;
  const rows = Math.ceil(seats.length / cols);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        <span className="text-xs text-muted-foreground">{seats.length} seats</span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-muted/40 p-4">
        <div className="mx-auto w-fit">
          <div className="mb-3 flex justify-end pr-2">
            <span className="rounded-md bg-background px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground ring-1 ring-border">
              Driver
            </span>
          </div>
          <div className="space-y-2">
            {Array.from({ length: rows }).map((_, r) => (
              <div key={r} className="flex items-center gap-2">
                {Array.from({ length: cols }).map((_, c) => {
                  const idx = r * cols + c;
                  const seat = seats[idx];
                  if (!seat) return <div key={c} className={sleeper ? "w-16" : "w-12"} />;
                  const showAisle = sleeper ? c === 2 : c === 2;
                  return (
                    <div key={c} className="flex items-center gap-2">
                      {showAisle && <div className="w-4" />}
                      <Seat
                        id={seat}
                        sleeper={!!sleeper}
                        status={
                          bookedSeats.includes(seat) ? "booked" :
                          selected.includes(seat) ? "selected" : "available"
                        }
                        onClick={() => onClick(seat)}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Seat({
  id, status, sleeper, onClick,
}: { id: string; status: "available" | "selected" | "booked"; sleeper: boolean; onClick: () => void }) {
  const base = sleeper ? "h-8 w-16" : "h-10 w-12";
  const styles: Record<typeof status, string> = {
    available: "bg-[var(--seat-available)] text-foreground hover:border-[#d84e55] hover:text-[#d84e55]",
    selected: "bg-[var(--seat-selected)] text-white border-[#22c55e] ring-2 ring-[#22c55e]/20",
    booked: "bg-[var(--seat-booked)] text-muted-foreground/60 cursor-not-allowed",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={status === "booked"}
      aria-label={`Seat ${id} ${status}`}
      className={`${base} flex items-center justify-center rounded-md border border-border text-xs font-bold transition ${styles[status]}`}
    >
      {id}
    </button>
  );
}

function Legend() {
  const items = [
    { label: "Available", cls: "bg-[var(--seat-available)] border-border" },
    { label: "Selected (Your Choice)", cls: "bg-[var(--seat-selected)] border-[#22c55e]" },
    { label: "Booked", cls: "bg-[var(--seat-booked)] border-border" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-2">
          <span className={`h-4 w-6 rounded border ${i.cls}`} />
          {i.label}
        </div>
      ))}
    </div>
  );
}
