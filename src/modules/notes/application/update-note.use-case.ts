import { Injectable } from '@nestjs/common';
import { NoteNotFoundError } from '../domain/note.errors.js';
import type { NoteChanges, NoteProps } from '../domain/note.js';
import { NoteRepository } from '../domain/note.repository.js';

@Injectable()
export class UpdateNoteUseCase {
  constructor(private readonly notes: NoteRepository) {}

  // ==========================================
  // 1. 修改自己的筆記
  // ==========================================
  async execute(userId: string, id: string, changes: NoteChanges): Promise<NoteProps> {
    const note = await this.notes.find(id, userId);
    if (!note) throw new NoteNotFoundError();

    note.edit(userId, changes);
    await this.notes.update(note);
    return note.toProps();
  }
}
