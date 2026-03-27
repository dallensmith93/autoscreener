import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const jobs = sqliteTable("jobs", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  department: text("department").notNull(),
  location: text("location").notNull(),
  employmentType: text("employment_type").notNull(),
  description: text("description").notNull(),
  keyRequirementsJson: text("key_requirements_json").notNull(),
  preferredSkillsJson: text("preferred_skills_json").notNull(),
  compensationNote: text("compensation_note").notNull(),
  knockoutQuestionsJson: text("knockout_questions_json").notNull(),
  hiringCriteria: text("hiring_criteria").notNull(),
  status: text("status").notNull().default("draft"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const candidates = sqliteTable("candidates", {
  id: text("id").primaryKey(),
  jobId: text("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone").notNull(),
  resumeFileName: text("resume_file_name"),
  resumeStorageKey: text("resume_storage_key"),
  answersJson: text("answers_json").notNull(),
  status: text("status").notNull().default("new"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const extractedProfiles = sqliteTable("extracted_profiles", {
  candidateId: text("candidate_id")
    .primaryKey()
    .references(() => candidates.id, { onDelete: "cascade" }),
  payloadJson: text("payload_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const followUpQuestions = sqliteTable("follow_up_questions", {
  id: text("id").primaryKey(),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  context: text("context").notNull(),
  answer: text("answer"),
  status: text("status").notNull().default("open"),
  createdAt: text("created_at").notNull(),
});

export const screeningResults = sqliteTable("screening_results", {
  candidateId: text("candidate_id")
    .primaryKey()
    .references(() => candidates.id, { onDelete: "cascade" }),
  payloadJson: text("payload_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const jackSummaries = sqliteTable("jack_summaries", {
  candidateId: text("candidate_id")
    .primaryKey()
    .references(() => candidates.id, { onDelete: "cascade" }),
  payloadJson: text("payload_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const timelineEvents = sqliteTable("timeline_events", {
  id: text("id").primaryKey(),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  metadataJson: text("metadata_json"),
  createdAt: text("created_at").notNull(),
});

export const internalNotes = sqliteTable("internal_notes", {
  id: text("id").primaryKey(),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  authorLabel: text("author_label").notNull(),
  body: text("body").notNull(),
  createdAt: text("created_at").notNull(),
});

export const communicationPreviews = sqliteTable("communication_previews", {
  id: text("id").primaryKey(),
  candidateId: text("candidate_id")
    .notNull()
    .references(() => candidates.id, { onDelete: "cascade" }),
  channel: text("channel").notNull(),
  subject: text("subject").notNull(),
  bodyPreview: text("body_preview").notNull(),
  status: text("status").notNull(),
  createdAt: text("created_at").notNull(),
});
