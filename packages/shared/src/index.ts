/** Domain contracts for Autonomous Recruiting Screener — shared by API and web. */

export type EmploymentType =
  | "full_time"
  | "part_time"
  | "contract"
  | "internship";

export type JobStatus = "draft" | "open" | "closed";

export type CandidateStatus =
  | "new"
  | "screening_in_progress"
  | "needs_more_info"
  | "recruiter_review"
  | "shortlisted"
  | "interview"
  | "declined"
  | "hired"
  | "archived";

export type ScreeningNextStep =
  | "reject"
  | "request_more_info"
  | "recruiter_review"
  | "phone_screen"
  | "hiring_manager_review";

export type MatchTier = "strong" | "moderate" | "weak" | "insufficient_data";

export interface KnockoutQuestion {
  id: string;
  question: string;
  required: boolean;
}

export interface JobOpening {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  description: string;
  keyRequirements: string[];
  preferredSkills: string[];
  compensationNote: string;
  knockoutQuestions: KnockoutQuestion[];
  hiringCriteria: string;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateJobInput {
  title: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  description: string;
  keyRequirements: string[];
  preferredSkills: string[];
  compensationNote: string;
  knockoutQuestions: KnockoutQuestion[];
  hiringCriteria: string;
  status?: JobStatus;
}

export interface ApplicationAnswers {
  knockoutAnswers: Record<string, string>;
  additionalNotes?: string;
}

export interface Candidate {
  id: string;
  jobId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  resumeFileName: string | null;
  resumeStorageKey: string | null;
  answers: ApplicationAnswers;
  status: CandidateStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApplicationInput {
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  answers: ApplicationAnswers;
}

/** Structured extraction — fields may be inferred; UI should label source. */
export interface ExtractedProfile {
  likelyCurrentTitle: string | null;
  experienceLevel: string | null;
  skills: string[];
  technologies: string[];
  education: string | null;
  certifications: string[];
  workHistorySignals: string[];
  location: string | null;
  compensationExpectation: string | null;
  missingDataPoints: string[];
  rawResumeSnippet: string | null;
  inferredFields: string[];
  confirmedFields: string[];
  updatedAt: string;
}

export interface FollowUpQuestion {
  id: string;
  candidateId: string;
  question: string;
  context: string;
  answer: string | null;
  status: "open" | "answered" | "skipped";
  createdAt: string;
}

export interface ScreeningResult {
  fitScore: number;
  matchTier: MatchTier;
  experienceAlignment: string;
  requirementCoverage: { requirement: string; met: boolean; note: string }[];
  possibleConcerns: string[];
  applicationCompleteness: number;
  recommendedNextStep: ScreeningNextStep;
  internalNotes: string;
  reasoningPlain: string;
  updatedAt: string;
}

export interface JackSummary {
  headline: string;
  bullets: string[];
  trustNote: string;
  updatedAt: string;
}

export type TimelineEventType =
  | "application_received"
  | "extraction_complete"
  | "follow_up_sent"
  | "follow_up_answered"
  | "screening_complete"
  | "status_changed"
  | "note_added"
  | "notification_sent";

export interface TimelineEvent {
  id: string;
  candidateId: string;
  type: TimelineEventType;
  title: string;
  detail: string;
  metadata?: Record<string, string>;
  createdAt: string;
}

export interface InternalNote {
  id: string;
  candidateId: string;
  authorLabel: string;
  body: string;
  createdAt: string;
}

export interface CommunicationPreview {
  id: string;
  candidateId: string;
  channel: "email" | "in_app";
  subject: string;
  bodyPreview: string;
  status: "draft" | "sent_mock";
  createdAt: string;
}

/** API DTO: candidate with nested Jack artifacts */
export interface CandidateDetail extends Candidate {
  job?: JobOpening;
  extracted?: ExtractedProfile | null;
  followUps: FollowUpQuestion[];
  screening?: ScreeningResult | null;
  jackSummary?: JackSummary | null;
  timeline: TimelineEvent[];
  notes: InternalNote[];
  communications: CommunicationPreview[];
}

export interface ApiError {
  error: string;
  code?: string;
}
