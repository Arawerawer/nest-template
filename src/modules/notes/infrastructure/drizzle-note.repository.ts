import { Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { NoteRepository } from '../domain/note.repository.js';
import { Note } from '../domain/note.js';
import { notes } from './notes.table.js';

@Injectable()
export class DrizzleNoteRepository extends NoteRepository {
  constructor(private readonly db: PostgresJsDatabase) {
    super();
  }

  // ==========================================
  // 1. 找自己的筆記
  // ==========================================
  async find(id: string, userId: string): Promise<Note | undefined> {
    const [row] = await this.db.select().from(notes).where(ownedBy(id, userId));
    return row && Note.restore(row);
  }

  // ==========================================
  // 2. 新增
  // ==========================================
  async insert(note: Note): Promise<void> {
    await this.db.insert(notes).values(note.toProps());
  }

  // ==========================================
  // 3. 更新
  // ==========================================
  async update(note: Note): Promise<void> {
    const { id, userId, title, content, updatedAt } = note.toProps();
    await this.db.update(notes).set({ title, content, updatedAt }).where(ownedBy(id, userId));
  }

  // ==========================================
  // 4. 刪除
  // ==========================================
  async delete(note: Note): Promise<void> {
    const { id, userId } = note.toProps();
    await this.db.delete(notes).where(ownedBy(id, userId));
  }
}

// ==========================================
// 5. 私有 helper
// ==========================================

// 連線角色會繞過 RLS，user_id 條件不能拿掉
function ownedBy(id: string, userId: string) {
  return and(eq(notes.id, id), eq(notes.userId, userId));
}
