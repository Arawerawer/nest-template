import { Injectable } from '@nestjs/common';
import { NoteNotFoundError } from '../domain/note.errors.js';
import { NoteRepository } from '../domain/note.repository.js';

@Injectable()
export class DeleteNoteUseCase {
  constructor(private readonly notes: NoteRepository) {}

  // ==========================================
  // 1. 刪除自己的筆記
  // ==========================================
  async execute(userId: string, id: string): Promise<void> {
    const note = await this.notes.find(id, userId);
    if (!note) throw new NoteNotFoundError();

    note.ensureOwnedBy(userId);
    await this.notes.delete(note);
  }
}
