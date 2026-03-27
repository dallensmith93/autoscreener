import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { JackPanel } from "@/components/jack/JackPanel";

export function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-canvas">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(61,139,253,0.12),_transparent_50%)]" />
      <div className="pointer-events-none absolute left-1/2 top-24 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-jack/10 blur-[100px]" />

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-4 pb-16 pt-10">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-display text-lg font-semibold">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-jack/40 bg-jack/10 text-sm font-bold text-jack">
              J
            </span>
            Autoscreener
          </div>
          <Link to="/app/jobs">
            <Button variant="ghost">Recruiter sign in</Button>
          </Link>
        </header>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mt-16 flex flex-1 flex-col gap-12 lg:flex-row lg:items-start"
        >
          <div className="flex-1 space-y-8">
            <p className="inline-flex rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
              Autonomous recruiting intake & screening prep for SMB teams
            </p>
            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-balance sm:text-5xl lg:text-[3.25rem]">
              Hire faster with{" "}
              <span className="bg-gradient-to-r from-jack to-accent bg-clip-text text-transparent">Jack</span>
              — your AI recruiting screener
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted">
              Jack helps teams publish structured roles, guide candidates through a premium application, extract
              resume signals, surface gaps, draft follow-ups, and route applicants with clear reasoning. Final
              decisions always stay with people — Jack handles the repetitive prep work.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/app/jobs/new">
                <Button>Create a job opening</Button>
              </Link>
              <Link to="/app/pipeline">
                <Button variant="ghost">Open reviewer workspace</Button>
              </Link>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {[
                "Structured intake that improves application quality",
                "Resume + response extraction with explicit inferred vs. confirmed fields",
                "Screening support: fit tiers, coverage, concerns — not auto-hire",
                "Operational dashboard, timelines, and mock candidate updates",
              ].map((t) => (
                <li
                  key={t}
                  className="rounded-xl border border-border/80 bg-surface/50 px-4 py-3 text-sm text-zinc-300"
                >
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="w-full max-w-md shrink-0 space-y-4 lg:sticky lg:top-28">
            <JackPanel subtitle="Meet Jack — built into every workflow">
              <p>
                I&apos;m here to accelerate first-pass review, not replace your judgment. I&apos;ll highlight
                alignment and gaps, suggest follow-ups when information is thin, and keep candidates informed with
                clear status language.
              </p>
              <p className="text-xs text-muted">
                Autoscreener is screening and coordination support. It does not make final hiring decisions and is
                not an employment eligibility authority.
              </p>
            </JackPanel>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
