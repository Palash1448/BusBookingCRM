import { Link, useLocation } from "@tanstack/react-router";
import { Bus, Ticket, UserCircle, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useState, useEffect } from "react";

export function SiteHeader() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  // Close menu on route change
  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2">
            <Bus className="h-7 w-7 text-[#d84e55]" />
            <span className="font-sans text-2xl font-black tracking-tighter select-none">
              <span className="text-[#d84e55]">red</span>
              <span className="text-gray-800">bus</span>
            </span>
          </Link>
          
          <nav className="hidden lg:flex items-center gap-1 text-sm border-l border-gray-200 pl-6 ml-2">
            <Link to="/" className="flex items-center gap-1.5 px-3 py-2 text-gray-700 hover:text-[#d84e55] font-semibold border-b-2 border-transparent hover:border-[#d84e55] transition-all">
              <Bus className="h-4 w-4" /> Bus Tickets
            </Link>
            <Link to="/" className="flex items-center gap-1.5 px-3 py-2 text-gray-400 font-medium cursor-not-allowed">
              Train Tickets <span className="text-[8px] bg-red-100 text-[#d84e55] px-1 rounded-full uppercase font-bold">New</span>
            </Link>
            <Link to="/" className="flex items-center gap-1.5 px-3 py-2 text-gray-400 font-medium cursor-not-allowed">
              Cab Rentals
            </Link>
          </nav>
        </div>
        <nav className="hidden md:flex items-center gap-4 text-sm font-medium">
          <Link
            to="/bookings"
            className="flex items-center gap-1.5 px-3 py-2 text-gray-700 hover:text-[#d84e55] transition-colors"
            activeProps={{ className: "text-[#d84e55]" }}
          >
            <Ticket className="h-4 w-4" /> My Bookings
          </Link>

          <div className="ml-2 flex items-center gap-2 border-l border-border pl-4">
            {user ? (
              <div className="flex items-center gap-3">
                {user.role === "admin" && (
                  <Link to="/admin" className="text-muted-foreground hover:text-foreground p-2 rounded-md hover:bg-muted transition-colors" title="Superadmin Portal">
                    Admin
                  </Link>
                )}
                {user.role === "agency" && (
                  <Link to="/agency" className="text-muted-foreground hover:text-foreground p-2 rounded-md hover:bg-muted transition-colors" title="Agency Portal">
                    Agency
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="flex items-center gap-1.5 rounded-md px-3 py-2 font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <UserCircle className="h-4 w-4" /> 
                  {user.firstName ? `Hi, ${user.firstName}` : "Profile"}
                </Link>
                <button 
                  onClick={logout}
                  className="text-muted-foreground hover:text-foreground p-2 rounded-md hover:bg-muted transition-colors"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                search={{ redirect: location.href }}
                className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Sign In
              </Link>
            )}
          </div>
        </nav>

        {/* Mobile Toggle */}
        <button
          className="md:hidden p-2 text-foreground -mr-2"
          onClick={() => setIsOpen(!isOpen)}
          aria-label="Toggle menu"
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      {isOpen && (
        <div className="md:hidden absolute top-16 left-0 w-full bg-background border-b border-border shadow-lg px-4 py-4 space-y-4">
          <Link
            to="/"
            className="block rounded-md px-3 py-2 font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            activeOptions={{ exact: true }}
            activeProps={{ className: "bg-muted text-foreground" }}
          >
            Search Buses
          </Link>

          <Link
            to="/bookings"
            className="block rounded-md px-3 py-2 font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            activeProps={{ className: "bg-muted text-foreground" }}
          >
            My Bookings
          </Link>

          <div className="border-t border-border pt-4">
            {user ? (
              <div className="space-y-3">
                <div className="px-3 py-2 flex items-center gap-2 font-medium text-foreground">
                  <UserCircle className="h-5 w-5" />
                  {user.firstName ? `Hi, ${user.firstName}` : "Profile"}
                </div>
                {user.role === "admin" && (
                  <Link to="/admin" className="block w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground rounded-md">
                    Admin Portal
                  </Link>
                )}
                {user.role === "agency" && (
                  <Link to="/agency" className="block w-full text-left px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground rounded-md">
                    Agency Portal
                  </Link>
                )}
                <button
                  onClick={() => { logout(); setIsOpen(false); }}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground rounded-md"
                >
                  <LogOut className="h-4 w-4" /> Sign Out
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                search={{ redirect: location.href }}
                className="flex items-center justify-center rounded-md bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
