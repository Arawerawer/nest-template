import { drizzle } from 'drizzle-orm/pg-proxy';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { Note } from '../domain/note.js';
import { DrizzleNoteRepository } from './drizzle-note.repository.js';

describe('DrizzleNoteRepository', () => {
  const execute = vi.fn();
  const repository = new DrizzleNoteRepository(drizzle(execute) as unknown as PostgresJsDatabase);
  const note = Note.create({ userId: 'user-1', title: '標題', content: '內容' });
  const { id } = note.toProps();

  beforeEach(() => execute.mockReset().mockResolvedValue({ rows: [] }));

  it.each([
    ['find', () => repository.find(id, 'user-1')],
    ['update', () => repository.update(note)],
    ['delete', () => repository.delete(note)],
  ])('%s 只碰自己的筆記', async (_name, run) => {
    await run();

    const [sql, params] = execute.mock.calls[0];
    expect(sql).toMatch(/where \("notes"\."id" = \$\d and "notes"\."user_id" = \$\d\)$/);
    expect(params.slice(-2)).toEqual([id, 'user-1']);
  });

  it('insert 寫入擁有者', async () => {
    await repository.insert(note);

    const [sql, params] = execute.mock.calls[0];
    expect(sql).toContain('insert into "notes"');
    expect(params).toContain('user-1');
  });
});
