import type { ExtractedProfile, FollowUpQuestion, JobOpening } from "@autoscreener/shared";
import { getOpenAI, modelName } from "./openaiClient.js";
import { newId } from "../../util/ids.js";
import { nowIso } from "../../util/time.js";

function deterministicFollowUps(
  job: JobOpening,
  extracted: ExtractedProfile,
  candidateId: string
): FollowUpQuestion[] {
  const out: FollowUpQuestion[] = [];
  const ts = nowIso();
  for (const m of extracted.missingDataPoints.slice(0, 3)) {
    out.push({
      id: newId(),
      candidateId,
      question: `Can you clarify or complete: ${m}?`,
      context: "Jack flagged this as missing or low-confidence for screening quality.",
      answer: null,
      status: "open",
      createdAt: ts,
    });
  }
  if (job.knockoutQuestions.length && out.length < 2) {
    const k = job.knockoutQuestions[0];
    out.push({
      id: newId(),
      candidateId,
      question: `Please confirm your answer to: ${k.question}`,
      context: "Jack suggests double-checking a role-critical response.",
      answer: null,
      status: "open",
      createdAt: ts,
    });
  }
  return out.slice(0, 4);
}

export async function generateFollowUps(args: {
  job: JobOpening;
  extracted: ExtractedProfile;
  candidateId: string;
}): Promise<FollowUpQuestion[]> {
  const client = getOpenAI();
  if (!client) return deterministicFollowUps(args.job, args.extracted, args.candidateId);

  const sys = `You are Jack. Propose 0-4 short follow-up questions to improve application completeness. Output JSON: { "questions": [ { "question": string, "context": string } ] }. Be professional and fair. No hiring decisions.`;

  const user = `Job: ${args.job.title}\nMissing: ${args.extracted.missingDataPoints.join(", ")}\nSkills extracted: ${args.extracted.skills.join(", ")}`;

  try {
    const res = await client.chat.completions.create({
      model: modelName(),
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user },
      ],
    });
    const raw = res.choices[0]?.message?.content;
    if (!raw) return deterministicFollowUps(args.job, args.extracted, args.candidateId);
    const parsed = JSON.parse(raw) as { questions?: { question: string; context: string }[] };
    const qs = parsed.questions ?? [];
    const ts = nowIso();
    return qs.slice(0, 4).map((q) => ({
      id: newId(),
      candidateId: args.candidateId,
      question: q.question,
      context: q.context || "Suggested by Jack to strengthen your application.",
      answer: null,
      status: "open" as const,
      createdAt: ts,
    }));
  } catch {
    return deterministicFollowUps(args.job, args.extracted, args.candidateId);
  }
}
