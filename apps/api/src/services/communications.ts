import type { CommunicationPreview } from "@autoscreener/shared";
import { newId } from "../util/ids.js";
import { nowIso } from "../util/time.js";

export function mockCandidateUpdateCommunication(args: {
  candidateId: string;
  firstName: string;
  statusLabel: string;
}): CommunicationPreview {
  return {
    id: newId(),
    candidateId: args.candidateId,
    channel: "email",
    subject: `Update on your application — we're reviewing your profile`,
    bodyPreview: `Hi ${args.firstName},\n\nThanks for applying. Your application is now: ${args.statusLabel}. This message is a demo of autonomous candidate updates — configure your ATS email in production.\n\n— The hiring team`,
    status: "sent_mock",
    createdAt: nowIso(),
  };
}

export function mockHandoffSummary(args: {
  candidateId: string;
  headline: string;
}): CommunicationPreview {
  return {
    id: newId(),
    candidateId: args.candidateId,
    channel: "in_app",
    subject: "Recruiter handoff snapshot",
    bodyPreview: args.headline,
    status: "draft",
    createdAt: nowIso(),
  };
}
