import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { CandidateDetail, CandidateStatus } from "@autoscreener/shared";
import { getCandidate, patchCandidateStatus, addCandidateNote } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/Input";
import { JackPanel } from "@/components/jack/JackPanel";

const statuses: CandidateStatus[] = [
  "new",
  "screening_in_progress",
  "needs_more_info",
  "recruiter_review",
  "shortlisted",
  "interview",
  "declined",
  "hired",
  "archived",
];

export function CandidateReview() {
  const { id } = useParams();
  const [data, setData] = useState<CandidateDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    getCandidate(id).then(setData).catch((e: Error) => setErr(e.message));
  }, [id]);

  if (err || !id) {
    return (
      <Card>
        <p className="text-danger">{err || "Missing id"}</p>
      </Card>
    );
  }

  if (!data) {
    return <div className="h-64 animate-pulse rounded-2xl bg-elevated" />;
  }

  const resumeHref =
    data.resumeStorageKey && data.resumeFileName
      ? `/uploads/${data.resumeStorageKey}`
      : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link to="/app/pipeline" className="text-sm text-muted hover:text-zinc-200">
            ← Pipeline
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold">
            {data.firstName} {data.lastName}
          </h1>
          <p className="text-muted">{data.email} · {data.phone}</p>
          {data.job && (
            <p className="mt-1 text-sm text-zinc-400">
              Applied to <span className="text-white">{data.job.title}</span>
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            className="rounded-xl border border-border bg-elevated px-4 py-2.5 text-sm"
            value={data.status}
            disabled={busy}
            onChange={(e) => {
              setBusy(true);
              void patchCandidateStatus(id, e.target.value as CandidateStatus)
                .then(setData)
                .finally(() => setBusy(false));
            }}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <Badge tone="jack">{data.status.replace(/_/g, " ")}</Badge>
        </div>
      </div>

      {data.jackSummary && (
        <JackPanel title="Jack — applicant snapshot" subtitle="Screening support, not a hiring verdict">
          <p className="font-medium text-white">{data.jackSummary.headline}</p>
          <ul className="mt-2 list-inside list-disc space-y-1 text-zinc-300">
            {data.jackSummary.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">{data.jackSummary.trustNote}</p>
        </JackPanel>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg font-semibold">Extracted profile</h2>
          <p className="mt-1 text-xs text-muted">
            Inferred fields are model guesses — confirm with human review. Direct application inputs are labeled
            separately where shown.
          </p>
          {data.extracted ? (
            <dl className="mt-4 space-y-2 text-sm">
              <div>
                <dt className="text-muted">Likely title</dt>
                <dd>{data.extracted.likelyCurrentTitle || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Experience level</dt>
                <dd>{data.extracted.experienceLevel || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Skills</dt>
                <dd>{data.extracted.skills.join(", ") || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Technologies</dt>
                <dd>{data.extracted.technologies.join(", ") || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Missing / low confidence</dt>
                <dd>{data.extracted.missingDataPoints.join(", ") || "None flagged"}</dd>
              </div>
              <div>
                <dt className="text-muted">Inferred field keys</dt>
                <dd className="font-mono text-xs text-warn">{data.extracted.inferredFields.join(", ") || "—"}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 text-muted">No extraction on file.</p>
          )}
          {resumeHref && (
            <a
              href={resumeHref}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-block text-sm text-jack hover:underline"
            >
              Open resume file ({data.resumeFileName})
            </a>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold">Screening & routing</h2>
          {data.screening ? (
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge tone="jack">Fit {data.screening.fitScore}</Badge>
                <Badge tone="neutral">{data.screening.matchTier.replace(/_/g, " ")}</Badge>
                <Badge tone="success">Next: {data.screening.recommendedNextStep.replace(/_/g, " ")}</Badge>
              </div>
              <p className="text-zinc-300">{data.screening.reasoningPlain}</p>
              <p className="text-xs text-muted">{data.screening.experienceAlignment}</p>
              <div>
                <p className="text-xs font-medium uppercase text-muted">Requirement coverage</p>
                <ul className="mt-2 space-y-1">
                  {data.screening.requirementCoverage.map((r) => (
                    <li key={r.requirement} className="flex gap-2 text-xs">
                      <span>{r.met ? "✓" : "○"}</span>
                      <span>
                        {r.requirement} — {r.note}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              {data.screening.possibleConcerns.length > 0 && (
                <div>
                  <p className="text-xs font-medium uppercase text-warn">Possible concerns</p>
                  <ul className="mt-1 list-inside list-disc text-warn">
                    {data.screening.possibleConcerns.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="rounded-lg border border-border bg-elevated/50 p-3 text-xs text-muted">
                Internal notes: {data.screening.internalNotes}
              </p>
            </div>
          ) : (
            <p className="mt-4 text-muted">No screening result.</p>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-lg font-semibold">Jack follow-ups</h2>
        <p className="text-sm text-muted">Generated from gaps — candidates can answer from their confirmation view (API supported).</p>
        <ul className="mt-4 space-y-3">
          {data.followUps.length === 0 ? (
            <li className="text-muted">No open follow-ups.</li>
          ) : (
            data.followUps.map((f) => (
              <li key={f.id} className="rounded-xl border border-border bg-elevated/40 p-4">
                <p className="font-medium">{f.question}</p>
                <p className="text-xs text-muted">{f.context}</p>
                {f.answer && <p className="mt-2 text-sm text-zinc-300">Answer: {f.answer}</p>}
                <Badge tone={f.status === "open" ? "warn" : "neutral"} className="mt-2">
                  {f.status}
                </Badge>
              </li>
            ))
          )}
        </ul>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-display text-lg font-semibold">Applicant timeline</h2>
          <ul className="mt-4 space-y-3">
            {data.timeline.map((t) => (
              <li key={t.id} className="border-l-2 border-jack/40 pl-3 text-sm">
                <p className="font-medium text-white">{t.title}</p>
                <p className="text-xs text-muted">{new Date(t.createdAt).toLocaleString()}</p>
                <p className="text-zinc-400">{t.detail}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-display text-lg font-semibold">Communications (demo)</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {data.communications.map((c) => (
              <li key={c.id} className="rounded-lg border border-border/80 bg-elevated/30 p-3">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">{c.subject}</span>
                  <Badge tone="neutral">{c.status}</Badge>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-xs text-muted">{c.bodyPreview}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="font-display text-lg font-semibold">Internal notes</h2>
        <div className="mt-4 space-y-3">
          <TextArea label="Add note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Handoff context for HM interview..." />
          <Button
            type="button"
            disabled={!note.trim() || busy}
            onClick={() => {
              setBusy(true);
              void addCandidateNote(id, note.trim(), "Reviewer")
                .then(setData)
                .then(() => setNote(""))
                .finally(() => setBusy(false));
            }}
          >
            Save note
          </Button>
          <ul className="space-y-2 border-t border-border pt-4">
            {data.notes.map((n) => (
              <li key={n.id} className="text-sm">
                <span className="text-muted">{n.authorLabel} · {new Date(n.createdAt).toLocaleString()}</span>
                <p className="text-zinc-300">{n.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <JackPanel subtitle="Human review checkpoint">
        Use Jack&apos;s packet to move faster, then apply your own bar for culture, role nuance, and fairness.
        Document decisions in notes so the next teammate has instant context.
      </JackPanel>
    </div>
  );
}
