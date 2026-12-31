import type { Note } from './note.js';

/** abstract class 同時當型別和 DI token */
export abstract class NoteRepository {
  /** 只找得到這個使用者自己的 */
  abstract find(id: string, userId: string): Promise<Note | undefined>;
  abstract insert(note: Note): Promise<void>;
  abstract update(note: Note): Promise<void>;
  abstract delete(note: Note): Promise<void>;
}
