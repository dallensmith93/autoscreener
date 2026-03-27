import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { getJobs } from "@/lib/api";
import type { JobOpening } from "@autoscreener/shared";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { JackPanel } from "@/components/jack/JackPanel";

export function JobList() {
  const [jobs, setJobs] = useState<JobOpening[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getJobs()
      .then(setJobs)
      .catch((e: Error) => setErr(e.message));
  }, []);

  if (err) {
    return (
      <Card>
        <p className="text-danger">{err}</p>
        <p className="mt-2 text-sm text-muted">Start the API with pnpm dev from the repo root.</p>
      </Card>
    );
  }

  if (!jobs) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-48 animate-pulse rounded-lg bg-elevated" />
        <div className="h-40 animate-pulse rounded-2xl bg-elevated" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Job openings</h1>
          <p className="mt-1 text-muted">Define roles once — Jack helps every applicant land with better context.</p>
        </div>
        <Link to="/app/jobs/new">
          <Button>New job</Button>
        </Link>
      </div>

      <JackPanel subtitle="Role setup guidance">
        Strong requirements and knockouts make extraction and routing dramatically more useful. Be specific about
        must-haves vs. nice-to-haves — I&apos;ll map candidates against what you publish.
      </JackPanel>

      {jobs.length === 0 ? (
        <Card className="text-center">
          <p className="text-lg font-medium">No jobs yet</p>
          <p className="mt-2 text-sm text-muted">Create your first opening to generate a candidate apply link.</p>
          <Link to="/app/jobs/new" className="mt-6 inline-block">
            <Button>Create job</Button>
          </Link>
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {jobs.map((j, i) => (
            <motion.li key={j.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="h-full transition hover:border-accent/40">
                <Link to={`/app/jobs/${j.id}`} className="block">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-semibold">{j.title}</h2>
                      <p className="text-sm text-muted">
                        {j.department} · {j.location}
                      </p>
                    </div>
                    <Badge tone={j.status === "open" ? "success" : "neutral"}>{j.status}</Badge>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-zinc-400">{j.description}</p>
                </Link>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">{j.employmentType.replace("_", " ")}</Badge>
                  <Link to={`/apply/${j.id}`} className="text-xs font-medium text-jack hover:underline">
                    Candidate apply link →
                  </Link>
                </div>
              </Card>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  );
}
