import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/public.decorator.js';

@Controller('health')
export class HealthController {
  // ==========================================
  // 1. GET /health：程式是否活著（不查資料庫）
  // ==========================================
  @Public()
  @Get()
  check() {
    return { status: 'ok' };
  }
}
