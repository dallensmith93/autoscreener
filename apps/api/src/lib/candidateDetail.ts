import { eq, desc } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { rowToJob } from "../mappers/job.js";
import { rowToCandidate } from "../mappers/candidate.js";
import type {
  CandidateDetail,
  ExtractedProfile,
  FollowUpQuestion,
  ScreeningResult,
  JackSummary,
  TimelineEvent,
} from "@autoscreener/shared";

export function loadDetail(candidateId: string): CandidateDetail | null {
  const row = db.select().from(schema.candidates).where(eq(schema.candidates.id, candidateId)).get();
  if (!row) return null;
  const cand = rowToCandidate(row);
  const jobRow = db.select().from(schema.jobs).where(eq(schema.jobs.id, cand.jobId)).get();
  const job = jobRow ? rowToJob(jobRow) : undefined;

  const ex = db
    .select()
    .from(schema.extractedProfiles)
    .where(eq(schema.extractedProfiles.candidateId, candidateId))
    .get();
  const extracted = ex ? (JSON.parse(ex.payloadJson) as ExtractedProfile) : null;

  const fus = db
    .select()
    .from(schema.followUpQuestions)
    .where(eq(schema.followUpQuestions.candidateId, candidateId))
    .orderBy(desc(schema.followUpQuestions.createdAt))
    .all();

  const followUps: FollowUpQuestion[] = fus.map((f) => ({
    id: f.id,
    candidateId: f.candidateId,
    question: f.question,
    context: f.context,
    answer: f.answer,
    status: f.status as FollowUpQuestion["status"],
    createdAt: f.createdAt,
  }));

  const sr = db
    .select()
    .from(schema.screeningResults)
    .where(eq(schema.screeningResults.candidateId, candidateId))
    .get();
  const screening = sr ? (JSON.parse(sr.payloadJson) as ScreeningResult) : null;

  const js = db
    .select()
    .from(schema.jackSummaries)
    .where(eq(schema.jackSummaries.candidateId, candidateId))
    .get();
  const jackSummary = js ? (JSON.parse(js.payloadJson) as JackSummary) : null;

  const te = db
    .select()
    .from(schema.timelineEvents)
    .where(eq(schema.timelineEvents.candidateId, candidateId))
    .orderBy(desc(schema.timelineEvents.createdAt))
    .all();
  const timeline: TimelineEvent[] = te.map((t) => ({
    id: t.id,
    candidateId: t.candidateId,
    type: t.type as TimelineEvent["type"],
    title: t.title,
    detail: t.detail,
    metadata: t.metadataJson ? (JSON.parse(t.metadataJson) as Record<string, string>) : undefined,
    createdAt: t.createdAt,
  }));

  const notes = db
    .select()
    .from(schema.internalNotes)
    .where(eq(schema.internalNotes.candidateId, candidateId))
    .orderBy(desc(schema.internalNotes.createdAt))
    .all();

  const comms = db
    .select()
    .from(schema.communicationPreviews)
    .where(eq(schema.communicationPreviews.candidateId, candidateId))
    .orderBy(desc(schema.communicationPreviews.createdAt))
    .all();

  return {
    ...cand,
    job,
    extracted,
    followUps,
    screening,
    jackSummary,
    timeline,
    notes: notes.map((n) => ({
      id: n.id,
      candidateId: n.candidateId,
      authorLabel: n.authorLabel,
      body: n.body,
      createdAt: n.createdAt,
    })),
    communications: comms.map((c) => ({
      id: c.id,
      candidateId: c.candidateId,
      channel: c.channel as "email" | "in_app",
      subject: c.subject,
      bodyPreview: c.bodyPreview,
      status: c.status as "draft" | "sent_mock",
      createdAt: c.createdAt,
    })),
  };
}
