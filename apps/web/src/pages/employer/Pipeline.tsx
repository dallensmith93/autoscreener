import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { Candidate, JobOpening } from "@autoscreener/shared";
import { getCandidates, getJobs } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { JackPanel } from "@/components/jack/JackPanel";

const statusTone: Record<string, "neutral" | "jack" | "success" | "warn" | "danger"> = {
  new: "neutral",
  screening_in_progress: "jack",
  needs_more_info: "warn",
  recruiter_review: "jack",
  shortlisted: "success",
  interview: "success",
  declined: "danger",
  hired: "success",
  archived: "neutral",
};

function formatStatus(s: string) {
  return s.replace(/_/g, " ");
}

export function Pipeline() {
  const [sp] = useSearchParams();
  const initialJob = sp.get("jobId") || "";
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [filterJob, setFilterJob] = useState(initialJob);
  const [q, setQ] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getJobs()
      .then(setJobs)
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    getCandidates(filterJob || undefined)
      .then(setCandidates)
      .catch((e: Error) => setErr(e.message));
  }, [filterJob]);

  const filtered = useMemo(() => {
    if (!candidates) return [];
    const qq = q.trim().toLowerCase();
    if (!qq) return candidates;
    return candidates.filter(
      (c) =>
        c.email.toLowerCase().includes(qq) ||
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(qq)
    );
  }, [candidates, q]);

  const jobTitle = (id: string) => jobs.find((j) => j.id === id)?.title || id;

  if (err) {
    return (
      <Card>
        <p className="text-danger">{err}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Pipeline</h1>
        <p className="mt-1 text-muted">Search, filter, and open any candidate for Jack&apos;s structured review packet.</p>
      </div>

      <JackPanel subtitle="Operational triage">
        Statuses are designed for real recruiting desks — move candidates as humans advance decisions. I surface
        summaries and suggested next steps; your team owns the outcome.
      </JackPanel>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <select
          className="w-full rounded-xl border border-border bg-elevated px-4 py-3 text-sm sm:max-w-xs"
          value={filterJob}
          onChange={(e) => setFilterJob(e.target.value)}
        >
          <option value="">All jobs</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </select>
        <input
          className="w-full rounded-xl border border-border bg-elevated px-4 py-3 text-sm outline-none focus:border-accent/60"
          placeholder="Search name or email…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {!candidates ? (
        <div className="h-40 animate-pulse rounded-2xl bg-elevated" />
      ) : filtered.length === 0 ? (
        <Card className="text-center text-muted">No applicants match.</Card>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-elevated text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Job</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-surface/40">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3">
                    <p className="font-medium text-white">
                      {c.firstName} {c.lastName}
                    </p>
                    <p className="text-xs text-muted">{c.email}</p>
                  </td>
                  <td className="px-4 py-3 text-muted">{jobTitle(c.jobId)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone[c.status] ?? "neutral"}>{formatStatus(c.status)}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/app/candidates/${c.id}`} className="text-jack hover:underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
