import type {
  ExtractedProfile,
  JobOpening,
  ScreeningResult,
  ScreeningNextStep,
  MatchTier,
} from "@autoscreener/shared";
import { getOpenAI, modelName } from "./openaiClient.js";
import { nowIso } from "../../util/time.js";

function scoreRequirement(
  req: string,
  extracted: ExtractedProfile,
  resumeLower: string
): { met: boolean; note: string } {
  const tokens = req
    .toLowerCase()
    .split(/[^a-z0-9+.#]+/)
    .filter((t) => t.length > 2);
  const hay = [
    ...extracted.skills.map((s) => s.toLowerCase()),
    ...extracted.technologies.map((s) => s.toLowerCase()),
    resumeLower,
    (extracted.education || "").toLowerCase(),
    (extracted.likelyCurrentTitle || "").toLowerCase(),
  ].join(" ");
  const hits = tokens.filter((t) => hay.includes(t));
  const met = hits.length >= Math.min(2, tokens.length) || (tokens.length === 1 && hits.length === 1);
  return {
    met,
    note: met ? "Signal present in materials." : "Limited explicit signal — human review recommended.",
  };
}

function deterministicScreening(job: JobOpening, extracted: ExtractedProfile): ScreeningResult {
  const resumeLower = (extracted.rawResumeSnippet || "").toLowerCase();
  const coverage = job.keyRequirements.map((r) => ({
    requirement: r,
    ...scoreRequirement(r, extracted, resumeLower),
  }));
  const metCount = coverage.filter((c) => c.met).length;
  const ratio = job.keyRequirements.length ? metCount / job.keyRequirements.length : 0;
  const completeness = Math.max(
    0,
    Math.min(
      100,
      100 -
        Math.min(60, extracted.missingDataPoints.length * 12) +
        Math.round(ratio * 30)
    )
  );
  let fitScore = Math.round(40 + ratio * 45 + Math.min(15, extracted.skills.length * 2));
  fitScore = Math.max(15, Math.min(95, fitScore));

  let matchTier: MatchTier = "moderate";
  if (ratio >= 0.7 && extracted.missingDataPoints.length <= 1) matchTier = "strong";
  else if (ratio < 0.35 || extracted.missingDataPoints.length > 3) matchTier = "weak";
  if (!extracted.rawResumeSnippet?.trim()) matchTier = "insufficient_data";

  const concerns: string[] = [];
  if (extracted.missingDataPoints.length) concerns.push("Application gaps detected");
  if (ratio < 0.5) concerns.push("Several requirements show weak signal");
  if (!extracted.likelyCurrentTitle) concerns.push("Role/title signal unclear");

  let recommendedNextStep: ScreeningNextStep = "recruiter_review";
  if (matchTier === "insufficient_data" || extracted.missingDataPoints.length > 2)
    recommendedNextStep = "request_more_info";
  else if (matchTier === "strong" && completeness >= 75) recommendedNextStep = "hiring_manager_review";
  else if (matchTier === "weak" && ratio < 0.25) recommendedNextStep = "reject";

  const reasoningPlain = `Jack mapped the candidate against ${job.keyRequirements.length} stated requirements. Estimated coverage: ${Math.round(ratio * 100)}%. This is screening support only — not a hiring decision.`;

  return {
    fitScore,
    matchTier,
    experienceAlignment:
      extracted.experienceLevel ||
      (ratio >= 0.55 ? "Appears aligned with seniority signals in materials." : "Seniority alignment unclear from materials."),
    requirementCoverage: coverage,
    possibleConcerns: concerns,
    applicationCompleteness: completeness,
    recommendedNextStep,
    internalNotes: `Auto-generated screening draft. Next: ${recommendedNextStep.replace(/_/g, " ")}.`,
    reasoningPlain,
    updatedAt: nowIso(),
  };
}

export async function runScreening(args: {
  job: JobOpening;
  extracted: ExtractedProfile;
}): Promise<ScreeningResult> {
  const base = deterministicScreening(args.job, args.extracted);
  const client = getOpenAI();
  if (!client) return base;

  try {
    const sys = `You are Jack. Refine screening SUPPORT (not a hiring decision). Output JSON matching:
{ "reasoningPlain": string, "internalNotes": string, "possibleConcerns": string[], "recommendedNextStep": one of reject|request_more_info|recruiter_review|phone_screen|hiring_manager_review }
Keep realistic and explainable. Do not claim legal compliance or final hire/no-hire.`;

    const user = JSON.stringify({
      jobTitle: args.job.title,
      requirements: args.job.keyRequirements,
      extracted: {
        title: args.extracted.likelyCurrentTitle,
        skills: args.extracted.skills,
        missing: args.extracted.missingDataPoints,
        tier: base.matchTier,
        fitScore: base.fitScore,
      },
    });

    const res = await client.chat.completions.create({
      model: modelName(),
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user },
      ],
    });
    const raw = res.choices[0]?.message?.content;
    if (!raw) return base;
    const p = JSON.parse(raw) as Partial<ScreeningResult>;
    const allowed: ScreeningNextStep[] = [
      "reject",
      "request_more_info",
      "recruiter_review",
      "phone_screen",
      "hiring_manager_review",
    ];
    const step = allowed.includes(p.recommendedNextStep as ScreeningNextStep)
      ? (p.recommendedNextStep as ScreeningNextStep)
      : base.recommendedNextStep;

    return {
      ...base,
      recommendedNextStep: step,
      reasoningPlain: p.reasoningPlain || base.reasoningPlain,
      internalNotes: p.internalNotes || base.internalNotes,
      possibleConcerns:
        Array.isArray(p.possibleConcerns) && p.possibleConcerns.length
          ? p.possibleConcerns
          : base.possibleConcerns,
      updatedAt: nowIso(),
    };
  } catch {
    return base;
  }
}
