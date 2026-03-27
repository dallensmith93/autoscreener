import type { ApplicationAnswers, Candidate, CreateApplicationInput } from "@autoscreener/shared";
import type { candidates } from "../db/schema.js";
import type { InferSelectModel } from "drizzle-orm";
import { nowIso } from "../util/time.js";

type CandidateRow = InferSelectModel<typeof candidates>;

export function rowToCandidate(row: CandidateRow): Candidate {
  return {
    id: row.id,
    jobId: row.jobId,
    email: row.email,
    firstName: row.firstName,
    lastName: row.lastName,
    phone: row.phone,
    resumeFileName: row.resumeFileName,
    resumeStorageKey: row.resumeStorageKey,
    answers: JSON.parse(row.answersJson) as ApplicationAnswers,
    status: row.status as Candidate["status"],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function applicationToInsert(
  id: string,
  jobId: string,
  input: CreateApplicationInput,
  resumeFileName: string | null,
  resumeStorageKey: string | null
): typeof candidates.$inferInsert {
  const ts = nowIso();
  return {
    id,
    jobId,
    email: input.email,
    firstName: input.firstName,
    lastName: input.lastName,
    phone: input.phone,
    resumeFileName,
    resumeStorageKey,
    answersJson: JSON.stringify(input.answers),
    status: "screening_in_progress",
    createdAt: ts,
    updatedAt: ts,
  };
}
