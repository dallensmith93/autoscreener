import { Router } from "express";
import { z } from "zod";
import { eq, desc, and } from "drizzle-orm";
import { db, schema } from "../db/index.js";
import { rowToCandidate } from "../mappers/candidate.js";
import { newId } from "../util/ids.js";
import { nowIso } from "../util/time.js";
import { makeTimelineEvent } from "../services/timeline.js";
import { loadDetail } from "../lib/candidateDetail.js";

export const candidatesRouter = Router();

candidatesRouter.get("/", (req, res, next) => {
  try {
    const jobId = z.string().optional().parse(req.query.jobId);
    const rows = jobId
      ? db
          .select()
          .from(schema.candidates)
          .where(eq(schema.candidates.jobId, jobId))
          .orderBy(desc(schema.candidates.createdAt))
          .all()
      : db.select().from(schema.candidates).orderBy(desc(schema.candidates.createdAt)).all();
    res.json(rows.map(rowToCandidate));
  } catch (e) {
    next(e);
  }
});

candidatesRouter.get("/:id", (req, res, next) => {
  try {
    const detail = loadDetail(req.params.id);
    if (!detail) return res.status(404).json({ error: "Candidate not found" });
    res.json(detail);
  } catch (e) {
    next(e);
  }
});

candidatesRouter.patch("/:id/status", (req, res, next) => {
  try {
    const schemaStatus = z.object({
      status: z.enum([
        "new",
        "screening_in_progress",
        "needs_more_info",
        "recruiter_review",
        "shortlisted",
        "interview",
        "declined",
        "hired",
        "archived",
      ]),
    });
    const parsed = schemaStatus.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const row = db.select().from(schema.candidates).where(eq(schema.candidates.id, req.params.id)).get();
    if (!row) return res.status(404).json({ error: "Candidate not found" });

    db.update(schema.candidates)
      .set({ status: parsed.data.status, updatedAt: nowIso() })
      .where(eq(schema.candidates.id, req.params.id))
      .run();

    const ev = makeTimelineEvent({
      candidateId: req.params.id,
      type: "status_changed",
      title: "Status updated",
      detail: `Moved to ${parsed.data.status.replace(/_/g, " ")}`,
    });
    db.insert(schema.timelineEvents).values({
      id: ev.id,
      candidateId: ev.candidateId,
      type: ev.type,
      title: ev.title,
      detail: ev.detail,
      metadataJson: null,
      createdAt: ev.createdAt,
    }).run();

    res.json(loadDetail(req.params.id));
  } catch (e) {
    next(e);
  }
});

candidatesRouter.post("/:id/notes", (req, res, next) => {
  try {
    const parsed = z.object({ body: z.string().min(1), authorLabel: z.string().optional() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const row = db.select().from(schema.candidates).where(eq(schema.candidates.id, req.params.id)).get();
    if (!row) return res.status(404).json({ error: "Candidate not found" });
    const id = newId();
    const ts = nowIso();
    db.insert(schema.internalNotes).values({
      id,
      candidateId: req.params.id,
      authorLabel: parsed.data.authorLabel || "Recruiter",
      body: parsed.data.body,
      createdAt: ts,
    }).run();
    const ev = makeTimelineEvent({
      candidateId: req.params.id,
      type: "note_added",
      title: "Internal note",
      detail: parsed.data.body.slice(0, 120),
    });
    db.insert(schema.timelineEvents).values({
      id: ev.id,
      candidateId: ev.candidateId,
      type: ev.type,
      title: ev.title,
      detail: ev.detail,
      metadataJson: null,
      createdAt: ev.createdAt,
    }).run();
    res.status(201).json(loadDetail(req.params.id));
  } catch (e) {
    next(e);
  }
});

candidatesRouter.patch("/:id/followups/:followUpId", (req, res, next) => {
  try {
    const parsed = z
      .object({
        answer: z.string().min(1),
        status: z.enum(["answered", "skipped"]).optional(),
      })
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const fu = db
      .select()
      .from(schema.followUpQuestions)
      .where(
        and(
          eq(schema.followUpQuestions.id, req.params.followUpId),
          eq(schema.followUpQuestions.candidateId, req.params.id)
        )
      )
      .get();
    if (!fu) return res.status(404).json({ error: "Follow-up not found" });

    const status = parsed.data.status ?? "answered";
    db.update(schema.followUpQuestions)
      .set({ answer: parsed.data.answer, status })
      .where(eq(schema.followUpQuestions.id, req.params.followUpId))
      .run();

    const ev = makeTimelineEvent({
      candidateId: req.params.id,
      type: "follow_up_answered",
      title: "Follow-up answered",
      detail: fu.question,
    });
    db.insert(schema.timelineEvents).values({
      id: ev.id,
      candidateId: ev.candidateId,
      type: ev.type,
      title: ev.title,
      detail: ev.detail,
      metadataJson: null,
      createdAt: ev.createdAt,
    }).run();

    res.json(loadDetail(req.params.id));
  } catch (e) {
    next(e);
  }
});
