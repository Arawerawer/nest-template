import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../../../shared/auth/current-user.decorator.js';
import { CreateNoteUseCase } from '../application/create-note.use-case.js';
import { DeleteNoteUseCase } from '../application/delete-note.use-case.js';
import { ListNotesQuery } from '../application/list-notes.query.js';
import { UpdateNoteUseCase } from '../application/update-note.use-case.js';
import {
  type CreateNoteBody,
  createNoteBodySchema,
  noteIdSchema,
  noteListResponseSchema,
  type NoteResponse,
  noteResponseSchema,
  type UpdateNoteBody,
  updateNoteBodySchema,
} from './notes.schemas.js';

@Controller('notes')
export class NotesController {
  constructor(
    private readonly listNotes: ListNotesQuery,
    private readonly createNote: CreateNoteUseCase,
    private readonly updateNote: UpdateNoteUseCase,
    private readonly deleteNote: DeleteNoteUseCase,
  ) {}

  // ==========================================
  // 1. GET /notes：列出自己的筆記
  // ==========================================
  @Get()
  async list(@CurrentUser() userId: string): Promise<NoteResponse[]> {
    return noteListResponseSchema.parse(await this.listNotes.execute(userId));
  }

  // ==========================================
  // 2. POST /notes：新增
  // ==========================================
  @Post()
  async create(
    @CurrentUser() userId: string,
    @Body({ schema: createNoteBodySchema }) body: CreateNoteBody,
  ): Promise<NoteResponse> {
    return noteResponseSchema.parse(await this.createNote.execute(userId, body));
  }

  // ==========================================
  // 3. PATCH /notes/:id：修改，只改有傳的欄位
  // ==========================================
  @Patch(':id')
  async update(
    @CurrentUser() userId: string,
    @Param('id', { schema: noteIdSchema }) id: string,
    @Body({ schema: updateNoteBodySchema }) body: UpdateNoteBody,
  ): Promise<NoteResponse> {
    return noteResponseSchema.parse(await this.updateNote.execute(userId, id, body));
  }

  // ==========================================
  // 4. DELETE /notes/:id：刪除，成功回 204
  // ==========================================
  @Delete(':id')
  @HttpCode(204)
  async remove(
    @CurrentUser() userId: string,
    @Param('id', { schema: noteIdSchema }) id: string,
  ): Promise<void> {
    await this.deleteNote.execute(userId, id);
  }
}
