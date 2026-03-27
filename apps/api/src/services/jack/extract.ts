import type {
  CreateApplicationInput,
  ExtractedProfile,
  JobOpening,
} from "@autoscreener/shared";
import { getOpenAI, modelName } from "./openaiClient.js";
import { nowIso } from "../../util/time.js";

const extractionSchemaHint = `Return a JSON object with keys:
likelyCurrentTitle (string|null), experienceLevel (string|null), skills (string[]), technologies (string[]),
education (string|null), certifications (string[]), workHistorySignals (string[]), location (string|null),
compensationExpectation (string|null), missingDataPoints (string[]), inferredFields (string[] - field names you inferred from resume not explicitly stated)`;

function heuristicExtract(
  resumeText: string,
  application: CreateApplicationInput
): ExtractedProfile {
  const lines = resumeText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const joined = resumeText.toLowerCase();
  const skills: string[] = [];
  const tech = [
    "typescript",
    "javascript",
    "python",
    "react",
    "node",
    "sql",
    "aws",
    "azure",
    "kubernetes",
    "docker",
  ].filter((t) => joined.includes(t));
  const inferred: string[] = [];
  let title: string | null = null;
  for (const line of lines.slice(0, 8)) {
    if (
      /engineer|developer|manager|analyst|designer|lead|director/i.test(line) &&
      line.length < 80
    ) {
      title = line;
      inferred.push("likelyCurrentTitle");
      break;
    }
  }
  if (tech.length) {
    skills.push(...tech.map((t) => t.charAt(0).toUpperCase() + t.slice(1)));
    inferred.push("skills", "technologies");
  }
  const missing: string[] = [];
  if (!application.phone?.trim()) missing.push("phone");
  if (!application.answers?.knockoutAnswers || Object.keys(application.answers.knockoutAnswers).length === 0)
    missing.push("role-specific answers");
  if (!resumeText.trim()) missing.push("resume text (non-plain resume — please paste summary in follow-up)");

  return {
    likelyCurrentTitle: title,
    experienceLevel: joined.includes("senior") ? "Senior" : joined.includes("junior") ? "Junior" : null,
    skills: skills.length ? skills : [],
    technologies: tech,
    education: null,
    certifications: [],
    workHistorySignals: lines.slice(0, 5),
    location: null,
    compensationExpectation: null,
    missingDataPoints: missing,
    rawResumeSnippet: resumeText.slice(0, 1200) || null,
    inferredFields: inferred,
    confirmedFields: ["email", "firstName", "lastName", "phone"].filter((k) => {
      const v = (application as unknown as Record<string, string>)[k];
      return String(v ?? "").trim().length > 0;
    }),
    updatedAt: nowIso(),
  };
}

export async function runJackExtraction(args: {
  job: JobOpening;
  application: CreateApplicationInput;
  resumeText: string;
}): Promise<ExtractedProfile> {
  const client = getOpenAI();
  if (!client) return heuristicExtract(args.resumeText, args.application);

  const sys = `You are Jack, the recruiting intelligence layer for "${args.job.title}". Extract structured candidate signals from resume text and application. Never claim legal eligibility or final hiring fit. Label inference honestly. ${extractionSchemaHint}`;

  const user = `Job requirements (key): ${args.job.keyRequirements.join("; ")}\nPreferred: ${args.job.preferredSkills.join("; ")}\n\nApplication JSON:\n${JSON.stringify(args.application, null, 2)}\n\nResume text:\n${args.resumeText.slice(0, 12000)}`;

  const res = await client.chat.completions.create({
    model: modelName(),
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: sys },
      { role: "user", content: user },
    ],
  });

  const raw = res.choices[0]?.message?.content;
  if (!raw) return heuristicExtract(args.resumeText, args.application);

  try {
    const p = JSON.parse(raw) as Partial<ExtractedProfile>;
    const confirmedFields = ["email", "firstName", "lastName", "phone"].filter((k) => {
      const v = (args.application as unknown as Record<string, string>)[k];
      return String(v ?? "").trim().length > 0;
    });
    return {
      likelyCurrentTitle: p.likelyCurrentTitle ?? null,
      experienceLevel: p.experienceLevel ?? null,
      skills: Array.isArray(p.skills) ? p.skills : [],
      technologies: Array.isArray(p.technologies) ? p.technologies : [],
      education: p.education ?? null,
      certifications: Array.isArray(p.certifications) ? p.certifications : [],
      workHistorySignals: Array.isArray(p.workHistorySignals) ? p.workHistorySignals : [],
      location: p.location ?? null,
      compensationExpectation: p.compensationExpectation ?? null,
      missingDataPoints: Array.isArray(p.missingDataPoints) ? p.missingDataPoints : [],
      rawResumeSnippet: args.resumeText.slice(0, 1200) || null,
      inferredFields: Array.isArray(p.inferredFields) ? p.inferredFields : ["extraction_via_model"],
      confirmedFields,
      updatedAt: nowIso(),
    };
  } catch {
    return heuristicExtract(args.resumeText, args.application);
  }
}
