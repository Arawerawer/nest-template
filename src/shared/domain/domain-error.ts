export type DomainErrorKind = 'not-found' | 'forbidden' | 'invalid';

/** domain 錯誤的基底 class（純 TS，不認識 HTTP；狀態碼由 DomainErrorFilter 決定） */
export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;
}
