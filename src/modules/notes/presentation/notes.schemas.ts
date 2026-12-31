import { z } from 'zod';

/** API 回傳格式，時間一律是 ISO 8601 字串（UTC） */
const isoDate = z.date().transform((date) => date.toISOString());

export const noteResponseSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  content: z.string(),
  createdAt: isoDate,
  updatedAt: isoDate,
});

export const noteListResponseSchema = z.array(noteResponseSchema);

export type NoteResponse = z.infer<typeof noteResponseSchema>;

// request 只檢查型別；必填、長度等規則在 domain/note.ts
export const noteIdSchema = z.uuid();

export const createNoteBodySchema = z.object({
  title: z.string(),
  content: z.string().default(''),
});

export const updateNoteBodySchema = z.object({
  title: z.string().optional(),
  content: z.string().optional(),
});

export type CreateNoteBody = z.infer<typeof createNoteBodySchema>;
export type UpdateNoteBody = z.infer<typeof updateNoteBodySchema>;
