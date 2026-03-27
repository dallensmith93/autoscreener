import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { JobOpening } from "@autoscreener/shared";
import { getJob, getCandidates, updateJob } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { JackPanel } from "@/components/jack/JackPanel";

export function JobDetail() {
  const { id } = useParams();
  const [job, setJob] = useState<JobOpening | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([getJob(id), getCandidates(id)])
      .then(([j, c]) => {
        setJob(j);
        setCount(c.length);
      })
      .catch((e: Error) => setErr(e.message));
  }, [id]);

  if (err || !id) {
    return (
      <Card>
        <p className="text-danger">{err || "Missing job"}</p>
      </Card>
    );
  }

  if (!job) {
    return <div className="h-48 animate-pulse rounded-2xl bg-elevated" />;
  }

  const applyUrl = `${window.location.origin}/apply/${job.id}`;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link to="/app/jobs" className="text-sm text-muted hover:text-zinc-200">
            ← Jobs
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold">{job.title}</h1>
          <p className="text-muted">
            {job.department} · {job.location}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={job.status === "open" ? "success" : "neutral"}>{job.status}</Badge>
          <Button
            variant="ghost"
            type="button"
            onClick={() =>
              void updateJob(job.id, { status: job.status === "open" ? "closed" : "open" }).then(setJob)
            }
          >
            Toggle open/closed
          </Button>
        </div>
      </div>

      <JackPanel subtitle="Share the candidate experience">
        Copy the apply link into your careers page or outbound messages. I&apos;ll walk applicants through resume
        upload, knockouts, and review — then prep structured packets for your team.
      </JackPanel>

      <Card>
        <p className="text-xs font-medium uppercase tracking-wide text-muted">Candidate apply URL</p>
        <p className="mt-2 break-all font-mono text-sm text-jack">{applyUrl}</p>
        <Button
          variant="jack"
          className="mt-4"
          type="button"
          onClick={() => void navigator.clipboard.writeText(applyUrl)}
        >
          Copy link
        </Button>
        <p className="mt-3 text-xs text-muted">{count !== null ? `${count} applicant(s) so far.` : ""}</p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display font-semibold">Requirements</h2>
          <ul className="mt-2 list-inside list-disc text-sm text-zinc-300">
            {job.keyRequirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-display font-semibold">Knockout questions</h2>
          <ul className="mt-2 space-y-2 text-sm text-zinc-300">
            {job.knockoutQuestions.map((k) => (
              <li key={k.id} className="rounded-lg border border-border/60 bg-elevated/40 px-3 py-2">
                {k.question || "(empty)"}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Link to={`/app/pipeline?jobId=${job.id}`}>
        <Button variant="primary">View applicants</Button>
      </Link>
    </div>
  );
}
