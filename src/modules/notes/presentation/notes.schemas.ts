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
