import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { ListNotesQuery } from './../src/modules/notes/application/list-notes.query.js';

const issuer = 'https://test.supabase.co/auth/v1';
const userId = '3f0c2f5e-6a3b-4c39-9a55-0d7d3f1b2c4d';
const note = {
  id: '7b1f7c34-0d0f-4b52-8f5c-1f4a0a4f6e21',
  title: '買菜清單',
  content: '牛奶',
  createdAt: new Date('2026-11-18T02:00:00Z'),
  updatedAt: new Date('2026-11-18T02:00:00Z'),
};

describe('App (e2e)', () => {
  let app: INestApplication<App>;
  let keys: Awaited<ReturnType<typeof generateKeyPair>>;
  const execute = vi.fn();
  const fetchJwks = vi.fn();

  const sign = (
    claims: { iss?: string; aud?: string; exp?: string; sub?: string } = {},
    key = keys.privateKey,
  ) =>
    new SignJWT()
      .setProtectedHeader({ alg: 'ES256', kid: 'test' })
      .setIssuer(claims.iss ?? issuer)
      .setAudience(claims.aud ?? 'authenticated')
      .setSubject(claims.sub ?? userId)
      .setExpirationTime(claims.exp ?? '5m')
      .sign(key);

  const getNotes = (token: string) =>
    request(app.getHttpServer()).get('/notes').set('Authorization', `Bearer ${token}`);

  beforeEach(async () => {
    keys = await generateKeyPair('ES256');
    const jwk = { ...(await exportJWK(keys.publicKey)), kid: 'test' };
    fetchJwks.mockReset().mockImplementation(async () => Response.json({ keys: [jwk] }));
    vi.stubGlobal('fetch', fetchJwks);
    execute.mockReset().mockResolvedValue([note]);

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ListNotesQuery)
      .useValue({ execute })
      .compile();
    app = moduleFixture.createNestApplication({ logger: false });
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    vi.unstubAllGlobals();
  });

  it('GET /health 不用登入', () =>
    request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' }));

  it('GET /notes 用 token 的 sub 查詢並回傳 ISO 時間', async () => {
    const response = await getNotes(await sign()).expect(200);

    expect(execute).toHaveBeenCalledWith(userId);
    expect(response.body).toEqual([
      {
        ...note,
        createdAt: '2026-11-18T02:00:00.000Z',
        updatedAt: '2026-11-18T02:00:00.000Z',
      },
    ]);
  });

  it('沒有 token 回 401', () => request(app.getHttpServer()).get('/notes').expect(401));

  it.each([
    ['iss 不對', { iss: 'https://evil.example/auth/v1' }],
    ['aud 不對', { aud: 'anon' }],
    ['過期', { exp: '-1m' }],
    ['sub 不是 uuid', { sub: 'abc' }],
  ])('%s 回 401', async (_name, claims) => {
    await getNotes(await sign(claims)).expect(401);
    expect(execute).not.toHaveBeenCalled();
  });

  it('別人的私鑰簽的 token 回 401', async () => {
    const other = await generateKeyPair('ES256');
    await getNotes(await sign({}, other.privateKey)).expect(401);
  });

  it('抓不到 JWKS 回 500，不是 401', async () => {
    fetchJwks.mockRejectedValue(new TypeError('fetch failed'));
    await getNotes(await sign()).expect(500);
  });
});
