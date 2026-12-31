import { Injectable } from '@nestjs/common';
import { Note, type NoteProps } from '../domain/note.js';
import { NoteRepository } from '../domain/note.repository.js';

@Injectable()
export class CreateNoteUseCase {
  constructor(private readonly notes: NoteRepository) {}

  // ==========================================
  // 1. 新增筆記
  // ==========================================
  async execute(userId: string, input: { title: string; content: string }): Promise<NoteProps> {
    const note = Note.create({ userId, ...input });
    await this.notes.insert(note);
    return note.toProps();
  }
}
