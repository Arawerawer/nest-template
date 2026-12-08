import {
  type ArgumentsHost,
  BadRequestException,
  Catch,
  ForbiddenException,
  type HttpException,
  NotFoundException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { DomainError, type DomainErrorKind } from '../domain/domain-error.js';

const toHttpException: Record<DomainErrorKind, (message: string) => HttpException> = {
  'not-found': (message) => new NotFoundException(message),
  forbidden: (message) => new ForbiddenException(message),
  invalid: (message) => new BadRequestException(message),
};

/** 轉成 Nest 內建的例外，錯誤格式就和其他錯誤一致 */
@Catch(DomainError)
export class DomainErrorFilter extends BaseExceptionFilter {
  catch(error: DomainError, host: ArgumentsHost) {
    super.catch(toHttpException[error.kind](error.message), host);
  }
}
