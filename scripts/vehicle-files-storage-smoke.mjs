import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

assert.equal(process.env.CI, 'true', 'Fixture restricted to disposable CI');
const local = Object.fromEntries(execFileSync('supabase', ['status', '-o', 'env'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  .split('\n').flatMap((line) => { const m = /^([A-Z_]+)="?([^"\r]*)"?$/.exec(line); return m ? [[m[1], m[2]]] : []; }));
assert.ok(['http://127.0.0.1:54321', 'http://localhost:54321'].includes(local.API_URL), 'Only local Supabase is allowed');
const api = local.API_URL;
const anon = local.ANON_KEY ?? local.PUBLISHABLE_KEY;
const adminKey = local.SERVICE_ROLE_KEY ?? local.SECRET_KEY;
assert.ok(anon && adminKey, 'Local fixture keys were not returned');
const app = 'http://127.0.0.1:3901';
const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP438DwHwAGgAJ/EEwb4QAAAABJRU5ErkJggg==', 'base64');
const email = 'autociclo-' + randomUUID() + '@example.com';
const password = 'Local-fixture-!' + randomUUID();
const admin = createClient(api, adminKey, { auth: { persistSession: false, autoRefreshToken: false } });
const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name: 'Storage CI fixture' } });
assert.ok(!created.error && created.data.user, 'Could not create local fixture user');
const user_id = created.data.user.id;

async function session() {
  const jar = new Map();
  const supabase = createServerClient(api, anon, { cookies: {
    getAll: () => [...jar].map(([name, value]) => ({ name, value })),
    setAll: (items) => { for (const { name, value } of items) jar.set(name, value); },
  } });
  const login = await supabase.auth.signInWithPassword({ email, password });
  assert.ok(!login.error && login.data.session?.user.id === user_id && jar.size > 0, 'Local owner sign-in failed');
  return { supabase, cookie: [...jar].map(([k, v]) => k + '=' + encodeURIComponent(v)).join('; ') };
}

const owner = await session();
const bucket = owner.supabase.storage.from('vehicle-files');
async function upload(path, kind) {
  const result = await bucket.upload(path, image, { contentType: 'image/png', upsert: false });
  assert.ok(!result.error && result.data.path === path, 'Owner could not upload synthetic ' + kind +
    '; status=' + (result.error?.statusCode ?? 'unknown'));
}

async function insert(table, row) {
  const result = await owner.supabase.from(table).insert(row);
  assert.ok(!result.error, 'Owner could not create fixture row for ' + table +
    '; code=' + (result.error?.code ?? 'unknown'));
}

const cases = [];
for (const legacy of [true, false]) {
  const stored = (path) => legacy ? bucket.getPublicUrl(path).data.publicUrl : path;
  const vehicle_id = randomUUID();
  const record_id = randomUUID();
  const doc = randomUUID();
  const attachment = randomUUID();
  const photoPath = ['vehicles', user_id, vehicle_id + '.png'].join('/');
  const docPath = ['documents', user_id, doc + '.png'].join('/');
  const attachmentPath = ['attachments', user_id, record_id, attachment + '.png'].join('/');
  await upload(photoPath, 'photo');
  await upload(docPath, 'document');
  await upload(attachmentPath, 'attachment');
  await insert('vehicles', { id: vehicle_id, user_id, brand: 'Fixture', model: 'Fixture', year_model: 2024, photo_url: stored(photoPath) });
  await insert('maintenance_records', { id: record_id, vehicle_id, user_id, service_date: '2026-01-01', mileage: 1, total_amount: 0 });
  await insert('vehicle_documents', { id: doc, vehicle_id, user_id, name: 'Fixture', category: 'outros', file_url: stored(docPath) });
  await insert('attachments', { id: attachment, vehicle_id, user_id, record_id, file_name: 'fixture.png', file_url: stored(attachmentPath) });
  const format = legacy ? 'legacy URL' : 'object path';
  cases.push({ kind: 'photo', id: vehicle_id, format }, { kind: 'document', id: doc, format }, { kind: 'attachment', id: attachment, format });
}

const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '--hostname', '127.0.0.1', '--port', '3901'], {
  stdio: 'ignore', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NEXT_PUBLIC_SUPABASE_URL: api, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon },
});
const closed = once(child, 'close');
try {
  let ready = false;
  for (let i = 0; i < 40 && child.exitCode === null; i++) {
    try {
      const response = await fetch(app + '/api/health', { signal: AbortSignal.timeout(2000) });
      if (response.ok) { ready = true; break; }
    } catch { /* Next is starting. */ }
    await sleep(750);
  }
  assert.ok(ready, 'Disposable Next server did not become ready');
  async function readFile({ kind, id, format }, cookie) {
    const label = kind + ', ' + format;
    const response = await fetch(app + '/api/vehicle-files?' + new URLSearchParams({ kind, id }), { headers: { Cookie: cookie }, redirect: 'manual', signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 302, 'App did not return a signed redirect: ' + label);
    assert.match(response.headers.get('Cache-Control') ?? '', /no-store/i, label);
    const location = response.headers.get('Location');
    assert.ok(location, 'Missing signed redirect: ' + label);
    const target = new URL(location);
    assert.ok(target.origin === api && target.pathname.startsWith('/storage/v1/object/sign/vehicle-files/'), 'Unexpected redirect target: ' + label);
    assert.ok(target.searchParams.get('token'), 'Missing signing token: ' + label);
    const file = await fetch(target, { redirect: 'error', signal: AbortSignal.timeout(10000) });
    assert.equal(file.status, 200, 'Storage redemption failed: ' + label);
    assert.match(file.headers.get('Content-Type') ?? '', /^image\/png\b/i, label);
    assert.equal(/^\s*attachment\b/i.test(file.headers.get('Content-Disposition') ?? ''), kind !== 'photo', 'Wrong delivery mode: ' + label);
    assert.ok(Buffer.from(await file.arrayBuffer()).equals(image), 'Wrong fixture bytes: ' + label);
    console.log('Private Storage OK: ' + label);
  }
  for (const file of cases) await readFile(file, owner.cookie);
  const fresh = await session();
  await readFile(cases.find((file) => file.kind === 'photo'), fresh.cookie);
} finally {
  if (child.exitCode === null) child.kill('SIGTERM');
  await closed;
}
