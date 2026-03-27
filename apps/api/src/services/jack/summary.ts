import type { Candidate, JobOpening, JackSummary, ScreeningResult } from "@autoscreener/shared";
import { getOpenAI, modelName } from "./openaiClient.js";
import { nowIso } from "../../util/time.js";

export async function buildJackSummary(args: {
  job: JobOpening;
  candidate: Candidate;
  screening: ScreeningResult;
}): Promise<JackSummary> {
  const trust =
    "Jack assists with intake and screening prep. Final decisions stay with your hiring team.";

  const client = getOpenAI();
  if (!client) {
    return {
      headline: `${args.candidate.firstName} ${args.candidate.lastName} — ${args.screening.matchTier.replace(/_/g, " ")} match for ${args.job.title}`,
      bullets: [
        `Fit score (informational): ${args.screening.fitScore}/100`,
        `Suggested next step: ${args.screening.recommendedNextStep.replace(/_/g, " ")}`,
        args.screening.possibleConcerns[0] || "No major flags in automated pass.",
      ],
      trustNote: trust,
      updatedAt: nowIso(),
    };
  }

  try {
    const sys = `You are Jack, concise recruiter copilot. Output JSON: { "headline": string, "bullets": string[] (max 4) }. Professional, neutral, no hiring guarantees.`;

    const user = JSON.stringify({
      job: args.job.title,
      candidate: `${args.candidate.firstName} ${args.candidate.lastName}`,
      screening: args.screening,
    });

    const res = await client.chat.completions.create({
      model: modelName(),
      temperature: 0.35,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user },
      ],
    });
    const raw = res.choices[0]?.message?.content;
    if (!raw)
      return {
        headline: `Screening snapshot: ${args.job.title}`,
        bullets: [`Next step suggestion: ${args.screening.recommendedNextStep}`],
        trustNote: trust,
        updatedAt: nowIso(),
      };
    const p = JSON.parse(raw) as { headline?: string; bullets?: string[] };
    return {
      headline: p.headline || "Applicant summary",
      bullets: Array.isArray(p.bullets) ? p.bullets.slice(0, 4) : [],
      trustNote: trust,
      updatedAt: nowIso(),
    };
  } catch {
    return {
      headline: `${args.candidate.firstName} ${args.candidate.lastName} — screening draft ready`,
      bullets: [`Suggested next step: ${args.screening.recommendedNextStep.replace(/_/g, " ")}`],
      trustNote: trust,
      updatedAt: nowIso(),
    };
  }
}
