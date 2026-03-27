import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { JobOpening, CandidateDetail } from "@autoscreener/shared";
import { getJob, submitApplication, answerFollowUp } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, TextArea } from "@/components/ui/Input";
import { JackPanel } from "@/components/jack/JackPanel";
import { Badge } from "@/components/ui/Badge";

const steps = ["Welcome", "Contact", "Resume", "Role questions", "Review"];

export function ApplyFlow() {
  const { jobId } = useParams();
  const [job, setJob] = useState<JobOpening | null>(null);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CandidateDetail | null>(null);

  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [knockoutAnswers, setKnockoutAnswers] = useState<Record<string, string>>({});
  const [additionalNotes, setAdditionalNotes] = useState("");

  useEffect(() => {
    if (!jobId) return;
    getJob(jobId)
      .then((j) => {
        setJob(j);
        const init: Record<string, string> = {};
        j.knockoutQuestions.forEach((k) => {
          init[k.id] = "";
        });
        setKnockoutAnswers(init);
      })
      .catch((e: Error) => setErr(e.message));
  }, [jobId]);

  const progress = useMemo(() => ((step + 1) / steps.length) * 100, [step]);

  async function submit() {
    if (!jobId) return;
    setSubmitting(true);
    setErr(null);
    try {
      const detail = await submitApplication(
        jobId,
        {
          email,
          firstName,
          lastName,
          phone,
          answers: { knockoutAnswers, additionalNotes: additionalNotes || undefined },
        },
        resume
      );
      setResult(detail);
      setStep(steps.length);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (err && !job) {
    return (
      <div className="min-h-screen bg-canvas px-4 py-16">
        <Card className="mx-auto max-w-lg">
          <p className="text-danger">{err}</p>
          <Link to="/" className="mt-4 inline-block text-jack hover:underline">
            Home
          </Link>
        </Card>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-canvas px-4 py-16">
        <div className="mx-auto max-w-lg space-y-4">
          <div className="h-10 animate-pulse rounded-lg bg-elevated" />
          <div className="h-48 animate-pulse rounded-2xl bg-elevated" />
        </div>
      </div>
    );
  }

  if (result && step >= steps.length) {
    return (
      <div className="min-h-screen bg-canvas px-4 py-12">
        <div className="mx-auto max-w-2xl space-y-6">
          <JackPanel title="Jack" subtitle="Application captured">
            Thanks {result.firstName}. I&apos;ve extracted structured signals and drafted screening notes for the
            team. You&apos;ll see demo status updates in your timeline — production connects to email/SMS providers.
          </JackPanel>
          <Card>
            <h2 className="font-display text-xl font-semibold">Your status</h2>
            <Badge tone="jack" className="mt-2">
              {result.status.replace(/_/g, " ")}
            </Badge>
            {result.screening && (
              <p className="mt-4 text-sm text-muted">
                Informational fit snapshot (not a decision): score {result.screening.fitScore} —{" "}
                {result.screening.matchTier.replace(/_/g, " ")}. Human recruiters review every profile.
              </p>
            )}
          </Card>
          {result.followUps.filter((f) => f.status === "open").length > 0 && (
            <Card>
              <h3 className="font-display font-semibold">Optional: answer Jack&apos;s follow-ups</h3>
              <p className="text-sm text-muted">Stronger answers help the team review you faster.</p>
              <FollowUpForms candidateId={result.id} followUps={result.followUps} onUpdate={setResult} />
            </Card>
          )}
          <Link to="/">
            <Button variant="ghost">Back to home</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="flex items-center justify-between">
          <Link to="/" className="text-sm text-muted hover:text-zinc-200">
            ← Home
          </Link>
          <span className="text-xs text-muted">Applying to {job.title}</span>
        </header>

        <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
          <div
            className="h-full rounded-full bg-gradient-to-r from-jack to-accent transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {step === 0 && (
          <Card className="space-y-4">
            <JackPanel subtitle="Guided application">
              I&apos;ll help you submit a complete packet: contact, resume, and role-specific questions. Your data
              is used for recruiting coordination — not automated final hiring decisions.
            </JackPanel>
            <h1 className="font-display text-2xl font-bold">{job.title}</h1>
            <p className="text-muted">
              {job.department} · {job.location} · {job.employmentType.replace("_", " ")}
            </p>
            <p className="text-sm leading-relaxed text-zinc-300">{job.description}</p>
          </Card>
        )}

        {step === 1 && (
          <Card className="space-y-4">
            <JackPanel subtitle="Contact details">
              Use an email you check often — demo updates will reference this application.
            </JackPanel>
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              <Input label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
            <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Card>
        )}

        {step === 2 && (
          <Card className="space-y-4">
            <JackPanel subtitle="Resume upload">
              Plain text (.txt) resumes extract best in the MVP demo. PDFs are stored but may parse lightly — your
              answers still power screening.
            </JackPanel>
            <label className="block space-y-2">
              <span className="text-xs font-medium uppercase text-muted">Resume file</span>
              <input
                type="file"
                accept=".txt,.md,.pdf,.doc,.docx"
                className="w-full text-sm text-muted file:mr-4 file:rounded-lg file:border-0 file:bg-jack/20 file:px-4 file:py-2 file:text-sm file:font-medium file:text-jack"
                onChange={(e) => setResume(e.target.files?.[0] ?? null)}
              />
            </label>
          </Card>
        )}

        {step === 3 && (
          <Card className="space-y-4">
            <JackPanel subtitle="Role-specific questions">
              Clear answers here improve requirement coverage in the reviewer dashboard.
            </JackPanel>
            {job.knockoutQuestions.map((k) => (
              <TextArea
                key={k.id}
                label={k.question || "Question"}
                value={knockoutAnswers[k.id] || ""}
                onChange={(e) => setKnockoutAnswers({ ...knockoutAnswers, [k.id]: e.target.value })}
              />
            ))}
            <TextArea
              label="Anything else we should know?"
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
            />
          </Card>
        )}

        {step === 4 && (
          <Card className="space-y-3 text-sm">
            <h2 className="font-display text-xl font-semibold">Review</h2>
            <p>
              <span className="text-muted">Name:</span> {firstName} {lastName}
            </p>
            <p>
              <span className="text-muted">Email:</span> {email}
            </p>
            <p>
              <span className="text-muted">Resume:</span> {resume?.name || "None attached"}
            </p>
          </Card>
        )}

        {err && <p className="text-sm text-danger">{err}</p>}

        <div className="flex justify-between">
          <Button variant="ghost" type="button" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            Back
          </Button>
          {step < steps.length - 1 ? (
            <Button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              disabled={
                (step === 1 && (!email || !firstName || !lastName || !phone)) ||
                (step === 3 &&
                  job.knockoutQuestions.some((k) => k.required && !(knockoutAnswers[k.id] || "").trim()))
              }
            >
              Continue
            </Button>
          ) : (
            <Button type="button" disabled={submitting} onClick={() => void submit()}>
              {submitting ? "Submitting…" : "Submit application"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function FollowUpForms({
  candidateId,
  followUps,
  onUpdate,
}: {
  candidateId: string;
  followUps: CandidateDetail["followUps"];
  onUpdate: (c: CandidateDetail) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  return (
    <ul className="mt-4 space-y-4">
      {followUps
        .filter((f) => f.status === "open")
        .map((f) => (
          <li key={f.id} className="rounded-xl border border-border bg-elevated/40 p-4">
            <p className="font-medium">{f.question}</p>
            <TextArea
              className="mt-2"
              value={drafts[f.id] || ""}
              onChange={(e) => setDrafts({ ...drafts, [f.id]: e.target.value })}
            />
            <Button
              className="mt-2"
              type="button"
              disabled={!drafts[f.id]?.trim() || busy === f.id}
              onClick={() => {
                setBusy(f.id);
                void answerFollowUp(candidateId, f.id, drafts[f.id]!.trim())
                  .then(onUpdate)
                  .finally(() => setBusy(null));
              }}
            >
              Submit answer
            </Button>
          </li>
        ))}
    </ul>
  );
}
