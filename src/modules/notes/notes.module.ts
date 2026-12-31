import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/database/database.module.js';
import { CreateNoteUseCase } from './application/create-note.use-case.js';
import { DeleteNoteUseCase } from './application/delete-note.use-case.js';
import { ListNotesQuery } from './application/list-notes.query.js';
import { UpdateNoteUseCase } from './application/update-note.use-case.js';
import { NoteRepository } from './domain/note.repository.js';
import { DrizzleNoteRepository } from './infrastructure/drizzle-note.repository.js';
import { NotesController } from './presentation/notes.controller.js';

@Module({
  imports: [DatabaseModule],
  controllers: [NotesController],
  providers: [
    ListNotesQuery,
    CreateNoteUseCase,
    UpdateNoteUseCase,
    DeleteNoteUseCase,
    { provide: NoteRepository, useClass: DrizzleNoteRepository },
  ],
})
export class NotesModule {}
