import { InvalidNoteError, NoteNotFoundError } from './note.errors.js';
import { CONTENT_MAX_LENGTH, Note, TITLE_MAX_LENGTH } from './note.js';

describe('Note', () => {
  const create = (title = '標題', content = '內容') =>
    Note.create({ userId: 'user-1', title, content });

  it('標題去掉前後空白', () => {
    expect(create('  買菜  ').toProps().title).toBe('買菜');
  });

  it.each([
    ['標題空白', '   ', ''],
    ['標題太長', 'a'.repeat(TITLE_MAX_LENGTH + 1), ''],
    ['內容太長', '標題', 'a'.repeat(CONTENT_MAX_LENGTH + 1)],
  ])('%s不能建立', (_name, title, content) => {
    expect(() => create(title, content)).toThrow(InvalidNoteError);
  });

  it('只改有傳的欄位', () => {
    const note = create();
    note.edit('user-1', { content: '新內容' });
    expect(note.toProps()).toMatchObject({ title: '標題', content: '新內容' });
  });

  it('修改時一樣檢查標題', () => {
    expect(() => create().edit('user-1', { title: ' ' })).toThrow(InvalidNoteError);
  });

  it('不是擁有者不能改，也不會動到內容', () => {
    const note = create();
    expect(() => note.edit('user-2', { title: '被改' })).toThrow(NoteNotFoundError);
    expect(note.toProps().title).toBe('標題');
  });
});
