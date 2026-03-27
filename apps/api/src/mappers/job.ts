import type { CreateJobInput, JobOpening, KnockoutQuestion } from "@autoscreener/shared";
import type { jobs } from "../db/schema.js";
import type { InferSelectModel } from "drizzle-orm";
import { nowIso } from "../util/time.js";
import { newId } from "../util/ids.js";

type JobRow = InferSelectModel<typeof jobs>;

export function rowToJob(row: JobRow): JobOpening {
  return {
    id: row.id,
    title: row.title,
    department: row.department,
    location: row.location,
    employmentType: row.employmentType as JobOpening["employmentType"],
    description: row.description,
    keyRequirements: JSON.parse(row.keyRequirementsJson) as string[],
    preferredSkills: JSON.parse(row.preferredSkillsJson) as string[],
    compensationNote: row.compensationNote,
    knockoutQuestions: JSON.parse(row.knockoutQuestionsJson) as KnockoutQuestion[],
    hiringCriteria: row.hiringCriteria,
    status: row.status as JobOpening["status"],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function inputToInsert(input: CreateJobInput, id: string): typeof jobs.$inferInsert {
  const ts = nowIso();
  return {
    id,
    title: input.title,
    department: input.department,
    location: input.location,
    employmentType: input.employmentType,
    description: input.description,
    keyRequirementsJson: JSON.stringify(input.keyRequirements),
    preferredSkillsJson: JSON.stringify(input.preferredSkills),
    compensationNote: input.compensationNote,
    knockoutQuestionsJson: JSON.stringify(input.knockoutQuestions),
    hiringCriteria: input.hiringCriteria,
    status: input.status ?? "open",
    createdAt: ts,
    updatedAt: ts,
  };
}

export function newJobId() {
  return newId();
}
