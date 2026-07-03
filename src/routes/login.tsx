import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { Bus } from "lucide-react";
import { z } from "zod";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({
    redirect: z.string().optional().catch(""),
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const { login, register, user } = useAuth();
  
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    firstName: "",
    lastName: "",
    operatorName: "",
    isAgency: false
  });

  useEffect(() => {
    if (user) {
      navigate({ to: redirect || "/" });
    }
  }, [user, navigate, redirect]);

  if (user) {
    return null; // Return null while the effect runs and redirects
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    
    try {
      if (isLogin) {
        await login({ username: formData.username, password: formData.password });
      } else {
        await register({
          ...formData,
          role: formData.isAgency ? "agency" : "user"
        });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData(prev => ({ ...prev, [e.target.name]: value }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <SiteHeader />
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 md:p-8 shadow-[var(--shadow-soft)]">
          <div className="flex flex-col items-center mb-8 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Bus className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl font-bold">
              {isLogin ? "Welcome Back" : "Create an Account"}
            </h1>
            <p className="text-sm text-muted-foreground mt-2">
              {isLogin ? "Sign in to manage your bookings." : "Sign up to start booking buses."}
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">First Name</span>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                    required={!isLogin}
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">Last Name</span>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                    required={!isLogin}
                  />
                </label>
              </div>
            )}

            {!isLogin && formData.isAgency && (
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Agency / Operator Name</span>
                <input
                  type="text"
                  name="operatorName"
                  value={formData.operatorName}
                  onChange={handleChange}
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                  required={!isLogin && formData.isAgency}
                />
              </label>
            )}
            
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Username</span>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                required
              />
            </label>
            
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Password</span>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                required
              />
            </label>

            {!isLogin && (
              <label className="flex items-center gap-2 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  name="isAgency"
                  checked={formData.isAgency}
                  onChange={handleChange}
                  className="h-4 w-4 accent-primary"
                />
                <span className="font-medium">Register as a Bus Agency?</span>
              </label>
            )}
            
            <Button type="submit" className="w-full mt-2" disabled={loading}>
              {loading ? "Processing..." : (isLogin ? "Sign In" : "Sign Up")}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <button
              type="button"
              onClick={() => { setIsLogin(!isLogin); setError(""); }}
              className="text-primary hover:underline font-medium"
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
