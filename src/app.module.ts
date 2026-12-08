import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { NotesModule } from './modules/notes/notes.module.js';
import { AuthModule } from './shared/auth/auth.module.js';
import { AppConfigModule } from './shared/config/config.module.js';
import { HealthController } from './shared/health/health.controller.js';
import { DomainErrorFilter } from './shared/http/domain-error.filter.js';

// pipe 和 filter 註冊在這裡而不是 main.ts，e2e 測試才會套用到
@Module({
  imports: [AppConfigModule, AuthModule, NotesModule],
  controllers: [HealthController],
  providers: [
    { provide: APP_PIPE, useFactory: () => new StandardSchemaValidationPipe() },
    { provide: APP_FILTER, useClass: DomainErrorFilter },
  ],
})
export class AppModule {}
