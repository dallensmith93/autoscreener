import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { eq, desc } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { inputToInsert, newJobId, rowToJob } from "../mappers/job.js";
import { nowIso } from "../util/time.js";
import { uploadsDir, processApplication } from "../services/applyPipeline.js";
import type { CreateJobInput, KnockoutQuestion } from "@autoscreener/shared";

const upload = multer({ dest: uploadsDir, limits: { fileSize: 8 * 1024 * 1024 } });

const answersSchema = z.object({
  knockoutAnswers: z.record(z.string(), z.string()),
  additionalNotes: z.string().optional(),
});

const applicationSchema = z.object({
  email: z.string().email(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(3),
  answers: answersSchema,
});

const knockoutSchema = z.object({
  id: z.string(),
  question: z.string(),
  required: z.boolean(),
});

const createJobSchema = z.object({
  title: z.string().min(1),
  department: z.string().min(1),
  location: z.string().min(1),
  employmentType: z.enum(["full_time", "part_time", "contract", "internship"]),
  description: z.string().min(1),
  keyRequirements: z.array(z.string()),
  preferredSkills: z.array(z.string()),
  compensationNote: z.string(),
  knockoutQuestions: z.array(knockoutSchema),
  hiringCriteria: z.string().min(1),
  status: z.enum(["draft", "open", "closed"]).optional(),
}) satisfies z.ZodType<CreateJobInput>;

export const jobsRouter = Router();

jobsRouter.get("/", (_req, res, next) => {
  try {
    const rows = db.select().from(schema.jobs).orderBy(desc(schema.jobs.createdAt)).all();
    res.json(rows.map(rowToJob));
  } catch (e) {
    next(e);
  }
});

jobsRouter.post("/", (req, res, next) => {
  try {
    const parsed = createJobSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const id = newJobId();
    db.insert(schema.jobs).values(inputToInsert(parsed.data, id)).run();
    const row = db.select().from(schema.jobs).where(eq(schema.jobs.id, id)).get()!;
    res.status(201).json(rowToJob(row));
  } catch (e) {
    next(e);
  }
});

jobsRouter.post("/:id/applications", upload.single("resume"), async (req, res, next) => {
  try {
    let body: unknown = req.body;
    if (typeof req.body?.payload === "string") {
      try {
        body = JSON.parse(req.body.payload);
      } catch {
        return res.status(400).json({ error: "Invalid payload JSON" });
      }
    }
    const parsed = applicationSchema.safeParse(body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const result = await processApplication({
      jobId: req.params.id,
      input: parsed.data,
      file: req.file,
    });
    if ("error" in result) return res.status(result.status).json({ error: result.error });
    res.status(201).json(result);
  } catch (e) {
    next(e);
  }
});

jobsRouter.get("/:id", (req, res, next) => {
  try {
    const row = db.select().from(schema.jobs).where(eq(schema.jobs.id, req.params.id)).get();
    if (!row) return res.status(404).json({ error: "Job not found" });
    res.json(rowToJob(row));
  } catch (e) {
    next(e);
  }
});

jobsRouter.patch("/:id", (req, res, next) => {
  try {
    const partial = createJobSchema.partial().safeParse(req.body);
    if (!partial.success) return res.status(400).json({ error: partial.error.flatten() });
    const existing = db.select().from(schema.jobs).where(eq(schema.jobs.id, req.params.id)).get();
    if (!existing) return res.status(404).json({ error: "Job not found" });
    const cur = rowToJob(existing);
    const nextData: CreateJobInput & { status?: typeof cur.status } = {
      title: partial.data.title ?? cur.title,
      department: partial.data.department ?? cur.department,
      location: partial.data.location ?? cur.location,
      employmentType: partial.data.employmentType ?? cur.employmentType,
      description: partial.data.description ?? cur.description,
      keyRequirements: partial.data.keyRequirements ?? cur.keyRequirements,
      preferredSkills: partial.data.preferredSkills ?? cur.preferredSkills,
      compensationNote: partial.data.compensationNote ?? cur.compensationNote,
      knockoutQuestions: (partial.data.knockoutQuestions ?? cur.knockoutQuestions) as KnockoutQuestion[],
      hiringCriteria: partial.data.hiringCriteria ?? cur.hiringCriteria,
      status: partial.data.status ?? cur.status,
    };
    db.update(schema.jobs)
      .set({
        title: nextData.title,
        department: nextData.department,
        location: nextData.location,
        employmentType: nextData.employmentType,
        description: nextData.description,
        keyRequirementsJson: JSON.stringify(nextData.keyRequirements),
        preferredSkillsJson: JSON.stringify(nextData.preferredSkills),
        compensationNote: nextData.compensationNote,
        knockoutQuestionsJson: JSON.stringify(nextData.knockoutQuestions),
        hiringCriteria: nextData.hiringCriteria,
        status: nextData.status!,
        updatedAt: nowIso(),
      })
      .where(eq(schema.jobs.id, req.params.id))
      .run();
    const row = db.select().from(schema.jobs).where(eq(schema.jobs.id, req.params.id)).get()!;
    res.json(rowToJob(row));
  } catch (e) {
    next(e);
  }
});
