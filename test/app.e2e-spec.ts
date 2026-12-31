import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { ListNotesQuery } from './../src/modules/notes/application/list-notes.query.js';
import { Note } from './../src/modules/notes/domain/note.js';
import { NoteRepository } from './../src/modules/notes/domain/note.repository.js';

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
  const repository = { find: vi.fn(), insert: vi.fn(), update: vi.fn(), delete: vi.fn() };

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
    Object.values(repository).forEach((mock) => mock.mockReset());
    // 和真的 repository 一樣，只找得到自己的
    repository.find.mockImplementation(async (id: string, owner: string) =>
      id === note.id && owner === userId ? Note.restore({ ...note, userId }) : undefined,
    );

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ListNotesQuery)
      .useValue({ execute })
      .overrideProvider(NoteRepository)
      .useValue(repository)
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

  // ==========================================
  // 寫入
  // ==========================================
  const send = (method: 'post' | 'patch' | 'delete', path: string, token: string) =>
    request(app.getHttpServer())[method](path).set('Authorization', `Bearer ${token}`);
  const otherUserId = '11111111-1111-4111-8111-111111111111';

  it('POST /notes 建立在自己名下，忽略 body 裡的 userId', async () => {
    const response = await send('post', '/notes', await sign())
      .send({ title: ' 新筆記 ', userId: otherUserId })
      .expect(201);

    expect(response.body).toMatchObject({ title: '新筆記', content: '' });
    expect(response.body).not.toHaveProperty('userId');
    expect(repository.insert.mock.calls[0][0].toProps().userId).toBe(userId);
  });

  it.each([
    ['沒有標題', {}],
    ['標題空白', { title: ' ' }],
    ['標題不是字串', { title: 1 }],
  ])('POST /notes %s回 400', async (_name, body) => {
    await send('post', '/notes', await sign())
      .send(body)
      .expect(400);
    expect(repository.insert).not.toHaveBeenCalled();
  });

  it('PATCH /notes/:id 只改有傳的欄位', async () => {
    const response = await send('patch', `/notes/${note.id}`, await sign())
      .send({ content: '豆漿' })
      .expect(200);

    expect(response.body).toMatchObject({ id: note.id, title: '買菜清單', content: '豆漿' });
    expect(repository.update).toHaveBeenCalledOnce();
  });

  it('DELETE /notes/:id 回 204', async () => {
    await send('delete', `/notes/${note.id}`, await sign()).expect(204);
    expect(repository.delete).toHaveBeenCalledOnce();
  });

  it('別人的筆記不能改也不能刪，回 404', async () => {
    const path = `/notes/${note.id}`;
    await send('patch', path, await sign({ sub: otherUserId }))
      .send({ title: 'x' })
      .expect(404);
    await send('delete', path, await sign({ sub: otherUserId })).expect(404);
    expect(repository.update).not.toHaveBeenCalled();
    expect(repository.delete).not.toHaveBeenCalled();
  });

  it('id 不是 uuid 回 400', async () => {
    await send('delete', '/notes/abc', await sign()).expect(400);
  });

  it.each(['post', 'patch', 'delete'] as const)('%s 沒有 token 回 401', async (method) => {
    const path = method === 'post' ? '/notes' : `/notes/${note.id}`;
    await request(app.getHttpServer())[method](path).expect(401);
  });
});
