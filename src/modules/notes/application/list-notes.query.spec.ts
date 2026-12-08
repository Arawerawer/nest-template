import { drizzle } from 'drizzle-orm/pg-proxy';
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { ListNotesQuery } from './list-notes.query.js';

describe('ListNotesQuery', () => {
  it('只查自己的筆記', async () => {
    const execute = vi.fn().mockResolvedValue({ rows: [] });
    const db = drizzle(execute) as unknown as PostgresJsDatabase;

    await new ListNotesQuery(db).execute('user-1');

    const [sql, params] = execute.mock.calls[0];
    expect(sql).toContain('where "notes"."user_id" = $1');
    expect(params).toEqual(['user-1']);
  });
});
