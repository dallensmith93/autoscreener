import { motion } from "framer-motion";

export function JackPanel({
  title = "Jack",
  subtitle,
  children,
}: {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <motion.aside
      initial={{ opacity: 0, x: 8 }}
      animate={{ opacity: 1, x: 0 }}
      className="relative overflow-hidden rounded-2xl border border-jack/25 bg-gradient-to-br from-jack/10 via-surface to-surface p-5 shadow-card"
    >
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-jack/20 blur-3xl" />
      <div className="relative flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-jack/40 bg-jack/15 font-display text-sm font-bold text-jack">
          J
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <p className="font-display text-sm font-semibold text-jack">{title}</p>
            {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
          </div>
          <div className="text-sm leading-relaxed text-zinc-300">{children}</div>
        </div>
      </div>
    </motion.aside>
  );
}
