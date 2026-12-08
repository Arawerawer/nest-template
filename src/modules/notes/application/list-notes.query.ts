import { Injectable } from '@nestjs/common';
import { desc, eq } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { notes } from '../infrastructure/notes.table.js';

export type NoteDto = {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class ListNotesQuery {
  constructor(private readonly db: PostgresJsDatabase) {}

  // ==========================================
  // 1. 列出使用者自己的筆記（新的在前）
  // ==========================================
  async execute(userId: string): Promise<NoteDto[]> {
    return (
      this.db
        .select({
          id: notes.id,
          title: notes.title,
          content: notes.content,
          createdAt: notes.createdAt,
          updatedAt: notes.updatedAt,
        })
        .from(notes)
        // 連線角色會繞過 RLS，這個條件不能拿掉
        .where(eq(notes.userId, userId))
        .orderBy(desc(notes.createdAt))
    );
  }
}
