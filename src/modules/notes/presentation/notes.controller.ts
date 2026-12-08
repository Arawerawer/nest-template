import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '../../../shared/auth/current-user.decorator.js';
import { ListNotesQuery } from '../application/list-notes.query.js';
import { noteListResponseSchema, type NoteResponse } from './notes.schemas.js';

@Controller('notes')
export class NotesController {
  constructor(private readonly listNotes: ListNotesQuery) {}

  // ==========================================
  // 1. GET /notes：列出自己的筆記
  // ==========================================
  @Get()
  async list(@CurrentUser() userId: string): Promise<NoteResponse[]> {
    return noteListResponseSchema.parse(await this.listNotes.execute(userId));
  }
}
