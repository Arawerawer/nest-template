import { Module, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import type { Env } from '../config/env.schema.js';

/** 包一層 class，關機時才拿得到連線來關 */
class PostgresClient {
  constructor(readonly sql: postgres.Sql) {}
}

// 用 PostgresJsDatabase 這個 class 當 token，注入時不用寫 @Inject()
@Module({
  providers: [
    {
      provide: PostgresClient,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        new PostgresClient(
          postgres(config.get('DATABASE_URL', { infer: true }), {
            // Supavisor transaction mode（6543）不支援 prepared statement
            prepare: false,
            // Cloud Run 每個 instance 各有一個連線池，會相乘
            max: 5,
          }),
        ),
    },
    {
      provide: PostgresJsDatabase,
      inject: [PostgresClient],
      useFactory: (client: PostgresClient) => drizzle(client.sql),
    },
  ],
  exports: [PostgresJsDatabase],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(private readonly client: PostgresClient) {}

  async onApplicationShutdown() {
    await this.client.sql.end({ timeout: 5 });
  }
}
