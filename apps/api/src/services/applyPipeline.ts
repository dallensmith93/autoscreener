import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { eq } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { rowToJob } from "../mappers/job.js";
import { applicationToInsert, rowToCandidate } from "../mappers/candidate.js";
import { newId } from "../util/ids.js";
import { nowIso } from "../util/time.js";
import { runJackExtraction } from "./jack/extract.js";
import { generateFollowUps } from "./jack/followup.js";
import { runScreening } from "./jack/screening.js";
import { buildJackSummary } from "./jack/summary.js";
import { makeTimelineEvent } from "./timeline.js";
import {
  mockCandidateUpdateCommunication,
  mockHandoffSummary,
} from "./communications.js";
import { loadDetail } from "../lib/candidateDetail.js";
import type { CandidateDetail, CreateApplicationInput, TimelineEvent } from "@autoscreener/shared";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadsDir = path.join(__dirname, "../../../uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

export function readResumeTextFromDisk(storageKey: string | null, originalName: string | null): string {
  if (!storageKey) return "";
  const full = path.join(uploadsDir, path.basename(storageKey));
  if (!fs.existsSync(full)) return "";
  const ext = (originalName || "").toLowerCase();
  if (ext.endsWith(".txt") || ext.endsWith(".md")) {
    return fs.readFileSync(full, "utf-8");
  }
  return "";
}

export async function processApplication(args: {
  jobId: string;
  input: CreateApplicationInput;
  file?: { path: string; originalname: string };
}): Promise<CandidateDetail | { error: string; status: number }> {
  const jobRow = db.select().from(schema.jobs).where(eq(schema.jobs.id, args.jobId)).get();
  if (!jobRow) return { error: "Job not found", status: 404 };
  const job = rowToJob(jobRow);
  if (job.status !== "open") return { error: "Job is not accepting applications", status: 400 };

  const candidateId = newId();
  const f = args.file;
  const storageKey = f ? path.basename(f.path) : null;
  const resumeFileName = f?.originalname ?? null;

  db.insert(schema.candidates)
    .values(applicationToInsert(candidateId, job.id, args.input, resumeFileName, storageKey))
    .run();

  const resumeText = readResumeTextFromDisk(storageKey, resumeFileName);
  const extracted = await runJackExtraction({
    job,
    application: args.input,
    resumeText,
  });

  db.insert(schema.extractedProfiles)
    .values({
      candidateId,
      payloadJson: JSON.stringify(extracted),
      updatedAt: nowIso(),
    })
    .run();

  const followUps = await generateFollowUps({ job, extracted, candidateId });
  for (const fu of followUps) {
    db.insert(schema.followUpQuestions).values({
      id: fu.id,
      candidateId: fu.candidateId,
      question: fu.question,
      context: fu.context,
      answer: fu.answer,
      status: fu.status,
      createdAt: fu.createdAt,
    }).run();
  }

  const screening = await runScreening({ job, extracted });
  db.insert(schema.screeningResults)
    .values({
      candidateId,
      payloadJson: JSON.stringify(screening),
      updatedAt: nowIso(),
    })
    .run();

  const candRow = db.select().from(schema.candidates).where(eq(schema.candidates.id, candidateId)).get()!;
  const cand = rowToCandidate(candRow);
  const jackSummary = await buildJackSummary({ job, candidate: cand, screening });
  db.insert(schema.jackSummaries)
    .values({
      candidateId,
      payloadJson: JSON.stringify(jackSummary),
      updatedAt: nowIso(),
    })
    .run();

  const events: TimelineEvent[] = [
    makeTimelineEvent({
      candidateId,
      type: "application_received",
      title: "Application received",
      detail: "Resume and responses captured for screening prep.",
    }),
    makeTimelineEvent({
      candidateId,
      type: "extraction_complete",
      title: "Jack extracted structured profile",
      detail: "Skills, signals, and gaps drafted for reviewer confirmation.",
    }),
    makeTimelineEvent({
      candidateId,
      type: "screening_complete",
      title: "Screening recommendation drafted",
      detail: screening.reasoningPlain,
    }),
    makeTimelineEvent({
      candidateId,
      type: "notification_sent",
      title: "Candidate update (demo)",
      detail: "Mock email queued — production connects to your messaging provider.",
    }),
  ];
  for (const ev of events) {
    db.insert(schema.timelineEvents).values({
      id: ev.id,
      candidateId: ev.candidateId,
      type: ev.type,
      title: ev.title,
      detail: ev.detail,
      metadataJson: ev.metadata ? JSON.stringify(ev.metadata) : null,
      createdAt: ev.createdAt,
    }).run();
  }

  const mockEmail = mockCandidateUpdateCommunication({
    candidateId,
    firstName: cand.firstName,
    statusLabel: "Screening in progress",
  });
  db.insert(schema.communicationPreviews).values({
    id: mockEmail.id,
    candidateId: mockEmail.candidateId,
    channel: mockEmail.channel,
    subject: mockEmail.subject,
    bodyPreview: mockEmail.bodyPreview,
    status: mockEmail.status,
    createdAt: mockEmail.createdAt,
  }).run();

  const handoff = mockHandoffSummary({
    candidateId,
    headline: jackSummary.headline,
  });
  db.insert(schema.communicationPreviews).values({
    id: handoff.id,
    candidateId: handoff.candidateId,
    channel: handoff.channel,
    subject: handoff.subject,
    bodyPreview: handoff.bodyPreview,
    status: handoff.status,
    createdAt: handoff.createdAt,
  }).run();

  return loadDetail(candidateId)!;
}
