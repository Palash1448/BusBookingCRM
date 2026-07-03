import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth, type UserProfile } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { Ticket, UserCircle, LogOut, Briefcase } from "lucide-react";
import { z } from "zod";
import { getBookings, formatINR, type Booking } from "@/lib/bus-data";

export const Route = createFileRoute("/profile")({
  validateSearch: z.object({
    redirect: z.string().optional().catch(""),
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const { user, updateProfile, logout } = useAuth();

  const [formData, setFormData] = useState<Partial<UserProfile>>({
    firstName: "",
    lastName: "",
    email: "",
    gender: "Male",
  });
  
  const [loading, setLoading] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoaded, setBookingsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<"trips" | "profile">("trips");

  useEffect(() => {
    if (user?.username) {
      getBookings(user.username)
        .then((data) => {
          setBookings(data);
          setBookingsLoaded(true);
        })
        .catch((err) => {
          console.error("Failed to load bookings", err);
          setBookings([]);
          setBookingsLoaded(true);
        });
    } else {
      setBookings([]);
      setBookingsLoaded(true);
    }
  }, [user?.username]);

  // If unauthenticated, go to login
  useEffect(() => {
    if (!user) {
      navigate({ to: "/login", search: { redirect } });
    } else if (user) {
      setFormData({
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        email: user.email || "",
        gender: user.gender || "Male",
        phone: user.phone || "",
      });
    }
  }, [user, navigate, redirect]);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await updateProfile(formData);
    setLoading(false);
    navigate({ to: redirect || "/" });
  };

  return (
    <div className="min-h-screen bg-muted/30 flex flex-col">
      <SiteHeader />
      
      {/* Banner */}
      <div className="bg-primary text-primary-foreground py-10 px-4 shadow-sm">
        <div className="mx-auto w-full max-w-5xl flex items-center gap-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-background text-primary shadow-md">
            {user.firstName ? (
              <span className="text-3xl font-display font-bold">{user.firstName.charAt(0).toUpperCase()}</span>
            ) : (
              <UserCircle className="h-8 w-8" />
            )}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">
              {user.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : "My Account"}
            </h1>
            <p className="text-primary-foreground/80 mt-0.5">{user.email || user.phone}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <div className="grid gap-6 md:grid-cols-[260px_1fr]">
          
          {/* Sidebar */}
          <aside className="space-y-1">
            <button 
              onClick={() => setActiveTab("trips")}
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left font-medium transition ${
                activeTab === "trips" 
                  ? "bg-primary/10 text-primary" 
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <Briefcase className="h-5 w-5" />
              My Trips
            </button>
            <button 
              onClick={() => setActiveTab("profile")}
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left font-medium transition ${
                activeTab === "profile" 
                  ? "bg-primary/10 text-primary" 
                  : "text-foreground hover:bg-muted"
              }`}
            >
              <UserCircle className="h-5 w-5" />
              My Profile
            </button>
            <button 
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left font-medium text-destructive transition hover:bg-destructive/10"
            >
              <LogOut className="h-5 w-5" />
              Sign Out
            </button>
          </aside>

          {/* Main Content Area */}
          <main className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-soft)] md:p-8">
            
            {activeTab === "profile" && (
              <div className="animate-in fade-in">
                <div className="mb-6 border-b border-border pb-4">
                  <h2 className="font-display text-xl font-bold">Your Profile</h2>
                  <p className="text-sm text-muted-foreground mt-1">Manage your personal details and contact information.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 max-w-md">
                  <div className="grid grid-cols-2 gap-4">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-foreground">First Name</span>
                      <input
                        type="text"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                        required
                      />
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-foreground">Last Name</span>
                      <input
                        type="text"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                        required
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-foreground">Email Address</span>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                      required
                    />
                  </label>
                  
                  {user.provider === 'google' && (
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium text-foreground">Mobile Number</span>
                      <div className="flex">
                        <span className="inline-flex items-center justify-center rounded-l-md border border-r-0 border-border bg-muted px-3 text-sm text-muted-foreground">
                          +91
                        </span>
                        <input
                          type="tel"
                          value={formData.phone || ""}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
                          className="h-10 w-full rounded-r-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                          required
                        />
                      </div>
                    </label>
                  )}

                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-foreground">Gender</span>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value as "Male" | "Female" | "Other" })}
                      className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                    >
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </label>

                  <div className="pt-4">
                    <Button type="submit" size="lg" disabled={loading}>
                      {loading ? "Saving..." : "Save Profile"}
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === "trips" && (
              <div className="animate-in fade-in">
                <div className="mb-6 border-b border-border pb-4">
                  <h2 className="font-display text-xl font-bold">My Trips</h2>
                  <p className="text-sm text-muted-foreground mt-1">View and manage your upcoming and past bookings.</p>
                </div>
                
                {bookingsLoaded && bookings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-12 text-center">
                    <Ticket className="mx-auto h-12 w-12 text-muted-foreground/60" />
                    <p className="mt-4 font-medium text-lg">No trips booked yet</p>
                    <p className="mt-1 text-sm text-muted-foreground max-w-[250px] mx-auto">You haven't booked any trips. Search for a bus to get started.</p>
                    <Button asChild className="mt-6"><Link to="/">Search buses</Link></Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bookings.map((b) => (
                      <Link
                        key={b.pnr}
                        to="/confirmation/$pnr"
                        params={{ pnr: b.pnr }}
                        className="block rounded-xl border border-border bg-background p-5 transition hover:border-primary/50 hover:shadow-sm"
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <div className="font-display text-lg font-bold">{b.from} <span className="text-muted-foreground font-sans text-sm mx-1">to</span> {b.to}</div>
                            <div className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
                              <span className="font-medium text-foreground">{b.operatorName}</span>
                              <span className="text-border">•</span> 
                              <span>{b.busType}</span>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-6 sm:text-right">
                            <div>
                              <div className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Status</div>
                              <div className="mt-0.5">
                                <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                  b.status === "CANCELLED" ? "bg-destructive/10 text-destructive border border-destructive/20" : "bg-success/10 text-success border border-success/20"
                                }`}>
                                  {b.status || "CONFIRMED"}
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">Journey Date</div>
                              <div className="text-sm font-medium mt-0.5 text-foreground">{new Date(b.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
                            </div>
                            <div>
                              <div className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">PNR</div>
                              <div className="font-mono text-sm font-bold mt-0.5 text-foreground">{b.pnr}</div>
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
            
          </main>
        </div>
      </div>
    </div>
  );
}
