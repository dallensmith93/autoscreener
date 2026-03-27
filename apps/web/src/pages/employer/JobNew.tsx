import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { CreateJobInput, EmploymentType, KnockoutQuestion } from "@autoscreener/shared";
import { createJob } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input, TextArea } from "@/components/ui/Input";
import { JackPanel } from "@/components/jack/JackPanel";

const steps = ["Basics", "Role", "Package & criteria", "Review"];

function newKnockout(): KnockoutQuestion {
  return { id: crypto.randomUUID(), question: "", required: true };
}

const defaultForm: CreateJobInput = {
  title: "",
  department: "",
  location: "",
  employmentType: "full_time",
  description: "",
  keyRequirements: ["", "", ""],
  preferredSkills: ["", ""],
  compensationNote: "Competitive — discuss with recruiting (placeholder for MVP)",
  knockoutQuestions: [newKnockout()],
  hiringCriteria: "",
  status: "open",
};

export function JobNew() {
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<CreateJobInput>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const progress = ((step + 1) / steps.length) * 100;

  async function publish() {
    setSaving(true);
    setErr(null);
    try {
      const cleaned: CreateJobInput = {
        ...form,
        keyRequirements: form.keyRequirements.map((s) => s.trim()).filter(Boolean),
        preferredSkills: form.preferredSkills.map((s) => s.trim()).filter(Boolean),
        knockoutQuestions: form.knockoutQuestions.filter((k) => k.question.trim()),
      };
      const job = await createJob(cleaned);
      nav(`/app/jobs/${job.id}`);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">New job opening</h1>
        <p className="mt-1 text-muted">Guided setup — Jack uses every field for smarter intake and screening prep.</p>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-elevated">
        <div
          className="h-full rounded-full bg-gradient-to-r from-jack to-accent transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      <p className="text-xs font-medium uppercase tracking-wider text-muted">
        Step {step + 1} of {steps.length} — {steps[step]}
      </p>

      {step === 0 && (
        <Card className="space-y-4">
          <JackPanel subtitle="Start with the essentials">
            Clear titles and locations reduce ambiguity when I summarize candidates for your team.
          </JackPanel>
          <Input
            label="Job title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Senior Software Engineer"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              placeholder="Engineering"
            />
            <Input
              label="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Remote — US"
            />
          </div>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">Employment type</span>
            <select
              className="w-full rounded-xl border border-border bg-elevated px-4 py-3 text-sm text-zinc-100 outline-none focus:border-accent/60"
              value={form.employmentType}
              onChange={(e) => setForm({ ...form, employmentType: e.target.value as EmploymentType })}
            >
              <option value="full_time">Full time</option>
              <option value="part_time">Part time</option>
              <option value="contract">Contract</option>
              <option value="internship">Internship</option>
            </select>
          </label>
        </Card>
      )}

      {step === 1 && (
        <Card className="space-y-4">
          <JackPanel subtitle="Requirements drive matching">
            I&apos;ll score coverage against key requirements and preferred skills — specificity beats buzzwords.
          </JackPanel>
          <TextArea
            label="Role description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="What will they own? Team context? Success in 90 days?"
          />
          <div className="space-y-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">Key requirements</span>
            {form.keyRequirements.map((r, i) => (
              <Input
                key={i}
                value={r}
                onChange={(e) => {
                  const next = [...form.keyRequirements];
                  next[i] = e.target.value;
                  setForm({ ...form, keyRequirements: next });
                }}
                placeholder={`Requirement ${i + 1}`}
              />
            ))}
            <Button
              type="button"
              variant="ghost"
              className="text-xs"
              onClick={() => setForm({ ...form, keyRequirements: [...form.keyRequirements, ""] })}
            >
              + Add requirement
            </Button>
          </div>
          <div className="space-y-2">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">Preferred skills</span>
            {form.preferredSkills.map((r, i) => (
              <Input
                key={i}
                value={r}
                onChange={(e) => {
                  const next = [...form.preferredSkills];
                  next[i] = e.target.value;
                  setForm({ ...form, preferredSkills: next });
                }}
                placeholder="e.g. React, SQL"
              />
            ))}
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card className="space-y-4">
          <JackPanel subtitle="Knockouts shape intake">
            Knockout answers flow straight into extraction and routing — keep questions fair and job-related.
          </JackPanel>
          <TextArea
            label="Compensation / package note"
            value={form.compensationNote}
            onChange={(e) => setForm({ ...form, compensationNote: e.target.value })}
          />
          <TextArea
            label="Hiring criteria (how you’ll evaluate fit)"
            value={form.hiringCriteria}
            onChange={(e) => setForm({ ...form, hiringCriteria: e.target.value })}
            placeholder="Prioritize customer empathy, ownership, and clear written communication..."
          />
          <div className="space-y-3">
            <span className="text-xs font-medium uppercase tracking-wide text-muted">Knockout / role questions</span>
            {form.knockoutQuestions.map((k, i) => (
              <div key={k.id} className="flex gap-2">
                <Input
                  className="flex-1"
                  value={k.question}
                  onChange={(e) => {
                    const next = [...form.knockoutQuestions];
                    next[i] = { ...next[i], question: e.target.value };
                    setForm({ ...form, knockoutQuestions: next });
                  }}
                  placeholder="Are you authorized to work in the US without sponsorship?"
                />
                <label className="flex items-center gap-2 whitespace-nowrap text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={k.required}
                    onChange={(e) => {
                      const next = [...form.knockoutQuestions];
                      next[i] = { ...next[i], required: e.target.checked };
                      setForm({ ...form, knockoutQuestions: next });
                    }}
                  />
                  Required
                </label>
              </div>
            ))}
            <Button
              type="button"
              variant="ghost"
              className="text-xs"
              onClick={() =>
                setForm({ ...form, knockoutQuestions: [...form.knockoutQuestions, newKnockout()] })
              }
            >
              + Add question
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card className="space-y-4">
          <JackPanel subtitle="Ready to publish">
            I&apos;ll generate the candidate apply link as soon as this job is live. You can edit later from the job
            page.
          </JackPanel>
          <div className="rounded-xl border border-border bg-elevated/50 p-4 text-sm text-zinc-300">
            <p className="font-medium text-white">{form.title || "Untitled role"}</p>
            <p className="text-muted">
              {form.department} · {form.location} · {form.employmentType.replace("_", " ")}
            </p>
            <p className="mt-3 line-clamp-4">{form.description}</p>
            <ul className="mt-3 list-inside list-disc text-muted">
              {form.keyRequirements.filter(Boolean).map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      {err && <p className="text-sm text-danger">{err}</p>}

      <div className="flex justify-between">
        <Button variant="ghost" type="button" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
          Back
        </Button>
        {step < steps.length - 1 ? (
          <Button type="button" onClick={() => setStep((s) => s + 1)}>
            Continue
          </Button>
        ) : (
          <Button type="button" disabled={saving} onClick={() => void publish()}>
            {saving ? "Publishing…" : "Publish job"}
          </Button>
        )}
      </div>
    </div>
  );
}
