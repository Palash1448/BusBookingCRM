import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { Plus, Bus, Ticket, Trash2, Edit2 } from "lucide-react";
import { useState, useEffect } from "react";
import { CITIES } from "@/lib/bus-data";

export const Route = createFileRoute("/agency")({
  head: () => ({ meta: [{ title: "Agency Portal — BuSBooking" }] }),
  component: AgencyDashboard,
});

const fetchAgencyData = async (endpoint: string, userId: string) => {
  const res = await fetch(`/api/agency/${endpoint}`, {
    headers: { "X-User-Id": userId }
  });
  if (!res.ok) throw new Error("Failed to fetch agency data");
  return res.json();
};

const createSchedule = async (data: any, userId: string) => {
  const res = await fetch("/api/agency/schedules", {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      "X-User-Id": userId
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create schedule");
  return res.json();
};

const updateSchedule = async (id: string, data: any, userId: string) => {
  const res = await fetch(`/api/agency/schedules/${id}`, {
    method: "PUT",
    headers: { 
      "Content-Type": "application/json",
      "X-User-Id": userId
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update schedule");
  return res.json();
};

const deleteSchedule = async (id: string, userId: string) => {
  const res = await fetch(`/api/agency/schedules/${id}`, {
    method: "DELETE",
    headers: { "X-User-Id": userId }
  });
  if (!res.ok) throw new Error("Failed to delete schedule");
  return res.json();
};

function AgencyDashboard() {
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<any | null>(null);

  useEffect(() => {
    if (!isLoading && !user) {
      navigate({ to: "/login", search: { redirect: "/agency" } });
    }
  }, [user, isLoading, navigate]);

  const { data: schedules } = useQuery({
    queryKey: ["agency-schedules", user?.id],
    queryFn: () => fetchAgencyData("schedules", user?.id || ""),
    enabled: !!user && user.role === "agency",
  });

  const { data: bookings } = useQuery({
    queryKey: ["agency-bookings", user?.id],
    queryFn: () => fetchAgencyData("bookings", user?.id || ""),
    enabled: !!user && user.role === "agency",
  });

  const addMutation = useMutation({
    mutationFn: (data: any) => createSchedule(data, user?.id || ""),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agency-schedules"] });
      setShowAdd(false);
    }
  });

  const editMutation = useMutation({
    mutationFn: (data: any) => updateSchedule(editingSchedule._id, data, user?.id || ""),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agency-schedules"] });
      setEditingSchedule(null);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteSchedule(id, user!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agency-schedules"] });
    }
  });

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to delete this schedule?")) {
      deleteMutation.mutate(id);
    }
  };

  if (!isLoading && user && user.role !== "agency") {
    return (
      <div className="min-h-screen bg-muted/30">
        <SiteHeader />
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold text-destructive mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-6">
            You are logged in as a customer. The Agency dashboard is only accessible to registered bus operator accounts.
          </p>
          <div className="flex flex-col gap-3">
            <Button onClick={() => navigate({ to: "/" })}>
              Go to Homepage
            </Button>
            <Button variant="outline" onClick={() => { logout(); navigate({ to: "/login", search: { redirect: "/agency" } }); }}>
              Sign Out / Switch Account
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-muted/30">
        <SiteHeader />
        <div className="p-12 text-center text-muted-foreground">Loading Agency Portal...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-3xl font-bold">Agency Dashboard</h1>
            <p className="text-muted-foreground mt-1">Managing fleet for: <span className="font-semibold text-foreground">{user.operatorName}</span></p>
          </div>
          <Button onClick={() => { setShowAdd(!showAdd); setEditingSchedule(null); }} className="gap-2">
            <Plus className="h-4 w-4" /> {showAdd ? "Cancel" : "Add Schedule"}
          </Button>
        </div>

        {(showAdd || editingSchedule) && (
          <div className="mb-8 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-lift)]">
            <h2 className="font-display text-lg font-bold mb-4">
              {editingSchedule ? "Edit Schedule" : "Add New Schedule"}
            </h2>
            <form 
              key={editingSchedule?._id || 'new'}
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const bPts = fd.get("boardingPoints")?.toString().split(",").map(p => p.trim()).filter(Boolean) || [];
                const dPts = fd.get("droppingPoints")?.toString().split(",").map(p => p.trim()).filter(Boolean) || [];
                
                const data = {
                  busType: fd.get("busType"),
                  from: fd.get("from"),
                  to: fd.get("to"),
                  departure: fd.get("departure"),
                  arrival: fd.get("arrival"),
                  date: fd.get("date"),
                  price: Number(fd.get("price")),
                  durationMin: 480, // hardcoded for demo
                  totalSeats: fd.get("busType")?.toString().includes("Sleeper") ? 30 : 40,
                  amenities: ["WiFi", "Charging Point", "Water Bottle"],
                  boardingPoints: bPts.length > 0 ? bPts : ["Main Terminal"],
                  droppingPoints: dPts.length > 0 ? dPts : ["Central Station"]
                };
                
                if (editingSchedule) {
                  editMutation.mutate(data);
                } else {
                  addMutation.mutate(data);
                }
              }}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Bus Type</span>
                <select name="busType" className="h-10 rounded-md border border-border px-3 text-sm" required defaultValue={editingSchedule?.busType || "AC Sleeper"}>
                  <option value="AC Sleeper">AC Sleeper</option>
                  <option value="AC Seater">AC Seater</option>
                  <option value="Volvo Multi-Axle">Volvo Multi-Axle</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">From</span>
                <select name="from" className="h-10 rounded-md border border-border px-3 text-sm" required defaultValue={editingSchedule?.from || "Bengaluru"}>
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">To</span>
                <select name="to" className="h-10 rounded-md border border-border px-3 text-sm" required defaultValue={editingSchedule?.to || "Mumbai"}>
                  {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Date</span>
                <input type="date" name="date" className="h-10 rounded-md border border-border px-3 text-sm" required defaultValue={editingSchedule?.date || new Date().toISOString().slice(0,10)} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Departure (HH:MM)</span>
                <input type="time" name="departure" className="h-10 rounded-md border border-border px-3 text-sm" required defaultValue={editingSchedule?.departure || "18:00"} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Arrival (HH:MM)</span>
                <input type="time" name="arrival" className="h-10 rounded-md border border-border px-3 text-sm" required defaultValue={editingSchedule?.arrival || "06:00"} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Price (₹)</span>
                <input type="number" name="price" className="h-10 rounded-md border border-border px-3 text-sm" required min="100" defaultValue={editingSchedule?.price || "1000"} />
              </label>
              <div className="lg:col-span-2 flex flex-col gap-1.5">
                <span className="text-sm font-medium">Boarding Points (comma separated)</span>
                <input type="text" name="boardingPoints" placeholder="e.g. Kolhapur ST Stand, Jaysingpur Corner" className="h-10 rounded-md border border-border px-3 text-sm" defaultValue={editingSchedule?.boardingPoints?.join(", ") || ""} />
              </div>
              <div className="lg:col-span-2 flex flex-col gap-1.5">
                <span className="text-sm font-medium">Dropping Points (comma separated)</span>
                <input type="text" name="droppingPoints" placeholder="e.g. Pune Swargate, Katraj" className="h-10 rounded-md border border-border px-3 text-sm" defaultValue={editingSchedule?.droppingPoints?.join(", ") || ""} />
              </div>
              <div className="flex gap-2 items-end lg:col-span-4 mt-2">
                <Button type="submit" className="flex-1" disabled={addMutation.isPending || editMutation.isPending}>
                  {editingSchedule ? (editMutation.isPending ? "Updating..." : "Update Schedule") : (addMutation.isPending ? "Saving..." : "Save Schedule")}
                </Button>
                <Button type="button" variant="outline" onClick={() => { setShowAdd(false); setEditingSchedule(null); }} className="flex-1">
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-2">
          {/* My Schedules */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold mb-4">
              <Bus className="h-5 w-5 text-primary" /> Active Schedules
            </h2>
            <div className="space-y-3">
              {(schedules || []).length === 0 ? (
                <div className="text-sm text-muted-foreground">No active schedules found.</div>
              ) : (schedules || []).map((s: any) => (
                <div key={s._id} className="flex justify-between items-center p-3 rounded-lg border border-border bg-background">
                  <div>
                    <div className="font-semibold text-sm">{s.from} → {s.to}</div>
                    <div className="text-xs text-muted-foreground">{s.date} • {s.departure} - {s.arrival}</div>
                    <div className="text-[10px] text-muted-foreground/80 mt-1 max-w-[280px] truncate" title={`Boarding: ${s.boardingPoints?.join(", ")}\nDropping: ${s.droppingPoints?.join(", ")}`}>
                      BP: {s.boardingPoints?.join(", ") || "None"} <br />
                      DP: {s.droppingPoints?.join(", ") || "None"}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-bold text-sm">₹{s.price}</div>
                      <div className="text-xs text-muted-foreground">{s.bookedSeats.length}/{s.totalSeats} seats</div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => { setEditingSchedule(s); setShowAdd(false); }}
                        className="text-muted-foreground hover:text-primary transition-colors p-1.5 rounded-md hover:bg-muted cursor-pointer"
                        title="Edit Schedule"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(s._id)}
                        className="text-muted-foreground hover:text-destructive transition-colors p-1.5 rounded-md hover:bg-muted cursor-pointer"
                        title="Delete Schedule"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Bookings */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold mb-4">
              <Ticket className="h-5 w-5 text-primary" /> Recent Bookings
            </h2>
            <div className="space-y-3">
              {(bookings || []).length === 0 ? (
                <div className="text-sm text-muted-foreground">No bookings found on your schedules.</div>
              ) : (bookings || []).slice(0, 10).map((b: any) => (
                <div key={b._id} className="flex justify-between items-center p-3 rounded-lg border border-border bg-background">
                  <div>
                    <div className="font-semibold text-sm">{b.pnr}</div>
                    <div className="text-xs text-muted-foreground">{b.passengers.length} passenger(s) • {b.from} to {b.to}</div>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      b.status === 'CANCELLED' ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'
                    }`}>
                      {b.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
