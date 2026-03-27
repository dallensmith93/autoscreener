import { Link, NavLink, Outlet } from "react-router-dom";

const nav = [
  { to: "/app/jobs", label: "Jobs" },
  { to: "/app/pipeline", label: "Pipeline" },
];

export function AppShell() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-border/80 bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-jack/40 bg-jack/10 text-sm font-bold text-jack">
              J
            </span>
            <span>
              Autoscreener<span className="text-muted"> · Jack</span>
            </span>
          </Link>
          <nav className="flex items-center gap-1">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive ? "bg-elevated text-white" : "text-muted hover:text-zinc-200"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
            <Link
              to="/"
              className="ml-2 rounded-lg px-3 py-2 text-sm text-muted hover:text-zinc-200"
            >
              Exit
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10">
        <Outlet />
      </main>
      <footer className="border-t border-border/60 py-6 text-center text-xs text-muted">
        Jack provides screening and coordination support — not final hiring decisions. Human review remains essential
        for fair, compliant recruiting.
      </footer>
    </div>
  );
}
