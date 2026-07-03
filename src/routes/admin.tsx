import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth-context";
import { SiteHeader } from "@/components/site-header";
import { Users, Ticket, Bus, DollarSign, Plus } from "lucide-react";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Superadmin Portal — BuSBooking" }] }),
  component: AdminDashboard,
});

const fetchAdminData = async (endpoint: string, userId: string) => {
  const res = await fetch(`/api/admin/${endpoint}`, {
    headers: { "X-User-Id": userId }
  });
  if (!res.ok) throw new Error("Failed to fetch admin data");
  return res.json();
};

const createAgency = async (data: any, adminId: string) => {
  const res = await fetch("/api/admin/agencies", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-User-Id": adminId,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || "Failed to create agency");
  }
  return res.json();
};

const updateSubscription = async ({ id, status }: { id: string; status: string }, adminId: string) => {
  const res = await fetch(`/api/admin/users/${id}/subscription`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "X-User-Id": adminId,
    },
    body: JSON.stringify({ subscriptionStatus: status }),
  });
  if (!res.ok) throw new Error("Failed to update subscription status");
  return res.json();
};

function AdminDashboard() {
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showAddAgency, setShowAddAgency] = useState(false);
  const [error, setError] = useState("");

  const addAgencyMutation = useMutation({
    mutationFn: (data: any) => createAgency(data, user!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      setShowAddAgency(false);
      setError("");
    },
    onError: (err: any) => {
      setError(err.message);
    }
  });

  const subMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => updateSubscription({ id, status }, user!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    }
  });

  const handleSubChange = (id: string, status: string) => {
    subMutation.mutate({ id, status });
  };

  useEffect(() => {
    if (!isLoading && !user) {
      navigate({ to: "/login", search: { redirect: "/admin" } });
    }
  }, [user, isLoading, navigate]);

  const { data: stats } = useQuery({
    queryKey: ["admin-stats", user?.id],
    queryFn: () => fetchAdminData("stats", user?.id || ""),
    enabled: !!user && user.role === "admin",
  });

  const { data: users } = useQuery({
    queryKey: ["admin-users", user?.id],
    queryFn: () => fetchAdminData("users", user?.id || ""),
    enabled: !!user && user.role === "admin",
  });

  const { data: bookings } = useQuery({
    queryKey: ["admin-bookings", user?.id],
    queryFn: () => fetchAdminData("bookings", user?.id || ""),
    enabled: !!user && user.role === "admin",
  });

  if (!isLoading && user && user.role !== "admin") {
    return (
      <div className="min-h-screen bg-muted/30">
        <SiteHeader />
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <h1 className="font-display text-2xl font-bold text-destructive mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-6">
            You do not have administrative privileges to view the Superadmin dashboard.
          </p>
          <div className="flex flex-col gap-3">
            <button 
              onClick={() => navigate({ to: "/" })}
              className="h-10 px-4 py-2 bg-primary text-primary-foreground rounded-md font-semibold text-sm hover:bg-primary/90 transition-colors"
            >
              Go to Homepage
            </button>
            <button 
              onClick={() => { logout(); navigate({ to: "/login", search: { redirect: "/admin" } }); }}
              className="h-10 px-4 py-2 border border-border bg-background text-foreground rounded-md font-semibold text-sm hover:bg-muted transition-colors"
            >
              Sign Out / Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-muted/30">
        <SiteHeader />
        <div className="p-12 text-center text-muted-foreground">Loading Admin Portal...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <SiteHeader />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h1 className="font-display text-3xl font-bold">Superadmin Dashboard</h1>
          <button
            onClick={() => { setShowAddAgency(!showAddAgency); setError(""); }}
            className="flex items-center gap-2 h-10 px-4 py-2 bg-primary text-primary-foreground rounded-md font-semibold text-sm hover:bg-primary/90 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" /> {showAddAgency ? "Cancel" : "Add Agency"}
          </button>
        </div>

        {showAddAgency && (
          <div className="mb-8 rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-lift)]">
            <h2 className="font-display text-lg font-bold mb-4">Add New Agency</h2>
            {error && (
              <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const data = Object.fromEntries(fd.entries());
                addAgencyMutation.mutate(data);
              }}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Agency / Operator Name</span>
                <input type="text" name="operatorName" className="h-10 rounded-md border border-border px-3 text-sm bg-background outline-none focus:border-ring focus:ring-2 focus:ring-ring/30" required />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">First Name (Contact)</span>
                <input type="text" name="firstName" className="h-10 rounded-md border border-border px-3 text-sm bg-background outline-none focus:border-ring focus:ring-2 focus:ring-ring/30" required />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Last Name (Contact)</span>
                <input type="text" name="lastName" className="h-10 rounded-md border border-border px-3 text-sm bg-background outline-none focus:border-ring focus:ring-2 focus:ring-ring/30" required />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Username</span>
                <input type="text" name="username" className="h-10 rounded-md border border-border px-3 text-sm bg-background outline-none focus:border-ring focus:ring-2 focus:ring-ring/30" required />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Password</span>
                <input type="password" name="password" className="h-10 rounded-md border border-border px-3 text-sm bg-background outline-none focus:border-ring focus:ring-2 focus:ring-ring/30" required />
              </label>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={addAgencyMutation.isPending}
                  className="h-10 w-full px-4 py-2 bg-primary text-primary-foreground rounded-md font-semibold text-sm hover:bg-primary/90 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {addAgencyMutation.isPending ? "Creating..." : "Save Agency"}
                </button>
              </div>
            </form>
          </div>
        )}
        
        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <StatCard title="Total Users" value={stats?.users || 0} icon={<Users className="h-5 w-5 text-primary" />} />
          <StatCard title="Total Bookings" value={stats?.bookings || 0} icon={<Ticket className="h-5 w-5 text-primary" />} />
          <StatCard title="Total Buses" value={stats?.schedules || 0} icon={<Bus className="h-5 w-5 text-primary" />} />
          <StatCard title="Revenue" value={`₹${(stats?.revenue || 0).toLocaleString()}`} icon={<DollarSign className="h-5 w-5 text-primary" />} />
        </div>

        {/* Tables */}
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Recent Users */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
            <h2 className="font-display text-lg font-bold mb-4">Recent Users</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                  <tr>
                    <th className="px-4 py-3">Username</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Agency Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(users || []).slice(0, 10).map((u: any) => (
                    <tr key={u._id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{u.username}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          u.role === 'admin' ? 'bg-destructive/10 text-destructive' :
                          u.role === 'agency' ? 'bg-primary/10 text-primary' :
                          'bg-muted text-muted-foreground'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{u.operatorName || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recent Bookings */}
          <section className="rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
            <h2 className="font-display text-lg font-bold mb-4">Recent Bookings</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                  <tr>
                    <th className="px-4 py-3">PNR</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(bookings || []).slice(0, 10).map((b: any) => (
                    <tr key={b._id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-bold">{b.pnr}</td>
                      <td className="px-4 py-3">{b.from} → {b.to}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          b.status === 'CANCELLED' ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'
                        }`}>
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Agencies & Subscriptions */}
        <section className="mt-8 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
          <h2 className="font-display text-lg font-bold mb-4">Agencies & Subscriptions</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border">
                <tr>
                  <th className="px-4 py-3">Agency Name</th>
                  <th className="px-4 py-3">Username</th>
                  <th className="px-4 py-3">Subscription Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(users || [])
                  .filter((u: any) => u.role === "agency")
                  .map((u: any) => (
                    <tr key={u._id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-semibold">{u.operatorName || "N/A"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{u.username}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium uppercase tracking-wider ${
                          u.subscriptionStatus === "Active" ? "bg-success/15 text-success" :
                          u.subscriptionStatus === "Expired" ? "bg-destructive/15 text-destructive" :
                          "bg-warning/15 text-warning"
                        }`}>
                          {u.subscriptionStatus || "Trial"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <select
                          value={u.subscriptionStatus || "Trial"}
                          onChange={(e) => handleSubChange(u._id, e.target.value)}
                          className="text-xs rounded border border-border bg-background px-2 py-1 outline-none focus:border-ring cursor-pointer"
                        >
                          <option value="Active">Active</option>
                          <option value="Expired">Expired</option>
                          <option value="Trial">Trial</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                {(users || []).filter((u: any) => u.role === "agency").length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground text-sm">
                      No agencies registered in the system yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string, value: string | number, icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5 shadow-[var(--shadow-soft)]">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
        {icon}
      </div>
      <div>
        <div className="text-sm font-medium text-muted-foreground">{title}</div>
        <div className="font-display text-2xl font-bold">{value}</div>
      </div>
    </div>
  );
}
