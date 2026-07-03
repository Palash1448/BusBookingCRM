import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "redbus — Book intercity bus tickets across India" },
      { name: "description", content: "Search, compare and book AC sleeper and seater bus tickets between cities. Live seat selection, secure checkout, instant PNR." },
      { name: "author", content: "redbus" },
      { property: "og:title", content: "redbus — Bus tickets, simplified" },
      { property: "og:description", content: "Search, compare and book intercity bus tickets in seconds." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" },
      { rel: "icon", href: "/icons8-bus-64.png" },
      { rel: "stylesheet", href: appCss },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

import { AuthProvider } from "../lib/auth-context";
import { SiteFooter } from "../components/site-footer";
import { Search, Ticket, UserCircle } from "lucide-react";

function MobileBottomNav() {
  return (
    <nav className="no-print fixed bottom-6 left-1/2 z-50 h-16 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-full border border-white/40 bg-white/70 p-2 shadow-[0_12px_40px_rgba(216,78,85,0.08),inset_0_1px_2px_rgba(255,255,255,0.6)] backdrop-blur-xl dark:border-gray-800/40 dark:bg-gray-950/60 dark:shadow-[0_12px_40px_rgba(0,0,0,0.3)] md:hidden">
      <div className="flex h-full items-center justify-around">
        <Link
          to="/"
          activeOptions={{ exact: true }}
          className="flex flex-col items-center justify-center gap-0.5 rounded-full px-4 py-1.5 text-gray-500 transition-all hover:text-[#d84e55] active:scale-95"
          activeProps={{ className: "bg-[#d84e55]/10 text-[#d84e55] font-bold shadow-[inset_0_1px_2px_rgba(216,78,85,0.1)]" }}
        >
          <Search className="h-5 w-5" />
          <span className="text-[10px]">Search</span>
        </Link>

        <Link
          to="/bookings"
          className="flex flex-col items-center justify-center gap-0.5 rounded-full px-4 py-1.5 text-gray-500 transition-all hover:text-[#d84e55] active:scale-95"
          activeProps={{ className: "bg-[#d84e55]/10 text-[#d84e55] font-bold shadow-[inset_0_1px_2px_rgba(216,78,85,0.1)]" }}
        >
          <Ticket className="h-5 w-5" />
          <span className="text-[10px]">Bookings</span>
        </Link>

        <Link
          to="/profile"
          className="flex flex-col items-center justify-center gap-0.5 rounded-full px-4 py-1.5 text-gray-500 transition-all hover:text-[#d84e55] active:scale-95"
          activeProps={{ className: "bg-[#d84e55]/10 text-[#d84e55] font-bold shadow-[inset_0_1px_2px_rgba(216,78,85,0.1)]" }}
        >
          <UserCircle className="h-5 w-5" />
          <span className="text-[10px]">Profile</span>
        </Link>
      </div>
    </nav>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="flex min-h-screen flex-col pb-24 md:pb-0">
          <div className="flex-1">
            {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
            <Outlet />
          </div>
          <SiteFooter />
          <MobileBottomNav />
        </div>
      </AuthProvider>
    </QueryClientProvider>
  );
}
