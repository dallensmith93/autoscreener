import type {
  Candidate,
  CandidateDetail,
  CreateJobInput,
  JobOpening,
} from "@autoscreener/shared";

async function parseError(res: Response): Promise<string> {
  try {
    const j = (await res.json()) as { error?: unknown };
    if (typeof j.error === "string") return j.error;
    return res.statusText;
  } catch {
    return res.statusText;
  }
}

export async function getJobs(): Promise<JobOpening[]> {
  const r = await fetch("/api/jobs");
  if (!r.ok) throw new Error(await parseError(r));
  return r.json();
}

export async function getJob(id: string): Promise<JobOpening> {
  const r = await fetch(`/api/jobs/${id}`);
  if (!r.ok) throw new Error(await parseError(r));
  return r.json();
}

export async function createJob(body: CreateJobInput): Promise<JobOpening> {
  const r = await fetch("/api/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(await parseError(r));
  return r.json();
}

export async function updateJob(id: string, patch: Partial<CreateJobInput>): Promise<JobOpening> {
  const r = await fetch(`/api/jobs/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!r.ok) throw new Error(await parseError(r));
  return r.json();
}

export async function getCandidates(jobId?: string): Promise<Candidate[]> {
  const q = jobId ? `?jobId=${encodeURIComponent(jobId)}` : "";
  const r = await fetch(`/api/candidates${q}`);
  if (!r.ok) throw new Error(await parseError(r));
  return r.json();
}

export async function getCandidate(id: string): Promise<CandidateDetail> {
  const r = await fetch(`/api/candidates/${id}`);
  if (!r.ok) throw new Error(await parseError(r));
  return r.json();
}

export async function submitApplication(
  jobId: string,
  payload: {
    email: string;
    firstName: string;
    lastName: string;
    phone: string;
    answers: { knockoutAnswers: Record<string, string>; additionalNotes?: string };
  },
  resume?: File | null
): Promise<CandidateDetail> {
  const fd = new FormData();
  fd.append(
    "payload",
    JSON.stringify({
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      phone: payload.phone,
      answers: payload.answers,
    })
  );
  if (resume) fd.append("resume", resume);
  const r = await fetch(`/api/jobs/${jobId}/applications`, { method: "POST", body: fd });
  if (!r.ok) throw new Error(await parseError(r));
  return r.json();
}

export async function patchCandidateStatus(
  id: string,
  status: Candidate["status"]
): Promise<CandidateDetail> {
  const r = await fetch(`/api/candidates/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!r.ok) throw new Error(await parseError(r));
  return r.json();
}

export async function addCandidateNote(
  id: string,
  body: string,
  authorLabel?: string
): Promise<CandidateDetail> {
  const r = await fetch(`/api/candidates/${id}/notes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ body, authorLabel }),
  });
  if (!r.ok) throw new Error(await parseError(r));
  return r.json();
}

export async function answerFollowUp(
  candidateId: string,
  followUpId: string,
  answer: string
): Promise<CandidateDetail> {
  const r = await fetch(`/api/candidates/${candidateId}/followups/${followUpId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answer, status: "answered" }),
  });
  if (!r.ok) throw new Error(await parseError(r));
  return r.json();
}
