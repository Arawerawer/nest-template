import { InvalidNoteError, NoteNotFoundError } from './note.errors.js';

export const TITLE_MAX_LENGTH = 100;
export const CONTENT_MAX_LENGTH = 10_000;

export type NoteProps = {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
};

export type NoteChanges = Partial<Pick<NoteProps, 'title' | 'content'>>;

export class Note {
  private constructor(private props: NoteProps) {}

  // ==========================================
  // 1. 建立新筆記
  // ==========================================
  static create(input: Pick<NoteProps, 'userId' | 'title' | 'content'>): Note {
    const now = new Date();
    return new Note({
      id: crypto.randomUUID(),
      userId: input.userId,
      title: validTitle(input.title),
      content: validContent(input.content),
      createdAt: now,
      updatedAt: now,
    });
  }

  // ==========================================
  // 2. 從資料庫還原（不重新驗證）
  // ==========================================
  static restore(props: NoteProps): Note {
    return new Note({ ...props });
  }

  // ==========================================
  // 3. 修改（只改有傳的欄位）
  // ==========================================
  edit(userId: string, changes: NoteChanges): void {
    this.ensureOwnedBy(userId);
    this.props = {
      ...this.props,
      title: changes.title === undefined ? this.props.title : validTitle(changes.title),
      content: changes.content === undefined ? this.props.content : validContent(changes.content),
      updatedAt: new Date(),
    };
  }

  // ==========================================
  // 4. 檢查擁有者
  // ==========================================
  ensureOwnedBy(userId: string): void {
    if (this.props.userId !== userId) throw new NoteNotFoundError();
  }

  // ==========================================
  // 5. 取出資料
  // ==========================================
  toProps(): NoteProps {
    return { ...this.props };
  }
}

// ==========================================
// 6. 私有 helper
// ==========================================
function validTitle(value: string): string {
  const title = value.trim();
  if (!title) throw new InvalidNoteError('請輸入標題');
  if (title.length > TITLE_MAX_LENGTH) {
    throw new InvalidNoteError(`標題最多 ${TITLE_MAX_LENGTH} 字`);
  }
  return title;
}

function validContent(content: string): string {
  if (content.length > CONTENT_MAX_LENGTH) {
    throw new InvalidNoteError(`內容最多 ${CONTENT_MAX_LENGTH} 字`);
  }
  return content;
}
