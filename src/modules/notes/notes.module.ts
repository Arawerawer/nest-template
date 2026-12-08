import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/database/database.module.js';
import { ListNotesQuery } from './application/list-notes.query.js';
import { NotesController } from './presentation/notes.controller.js';

@Module({
  imports: [DatabaseModule],
  controllers: [NotesController],
  providers: [ListNotesQuery],
})
export class NotesModule {}
