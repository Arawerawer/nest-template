import { DomainError } from '../../../shared/domain/domain-error.js';

/** 不存在，或不是自己的（不區分，避免讓人猜出別人有哪些筆記） */
export class NoteNotFoundError extends DomainError {
  readonly kind = 'not-found';

  constructor() {
    super('找不到這則筆記');
  }
}

export class InvalidNoteError extends DomainError {
  readonly kind = 'invalid';
}
