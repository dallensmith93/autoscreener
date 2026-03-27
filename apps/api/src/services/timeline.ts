import type { TimelineEvent, TimelineEventType } from "@autoscreener/shared";
import { newId } from "../util/ids.js";
import { nowIso } from "../util/time.js";

export function makeTimelineEvent(args: {
  candidateId: string;
  type: TimelineEventType;
  title: string;
  detail: string;
  metadata?: Record<string, string>;
}): TimelineEvent {
  return {
    id: newId(),
    candidateId: args.candidateId,
    type: args.type,
    title: args.title,
    detail: args.detail,
    metadata: args.metadata,
    createdAt: nowIso(),
  };
}
