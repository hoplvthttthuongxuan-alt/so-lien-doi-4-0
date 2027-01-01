import test from 'node:test';
import assert from 'node:assert/strict';
import healthHandler from '../netlify/functions/health.ts';
import authVerifyHandler from '../netlify/functions/auth-verify.ts';
import aiStatusHandler from '../netlify/functions/ai-status.ts';
import aiGenerateHandler from '../netlify/functions/ai-generate.ts';
import { detectChildPiiRisk } from '../netlify/functions/_lib/backendCore.ts';

test('Netlify Function /api/health returns service and Firebase readiness', async () => {
  const res = await healthHandler(new Request('https://example.netlify.app/api/health', { method: 'GET' }));
  assert.equal(res.status, 200);
  const data = (await res.json()) as Record<string, unknown>;
  assert.equal(data.ok, true);
  assert.equal(data.runtime, 'netlify-functions');
  assert.equal(data.firebaseConfigured, true);
  assert.equal(data.firebaseProjectId, 'herculian-park-w2sm5');
});

test('Netlify Function /api/auth/verify rejects missing or forged Bearer tokens with 401', async () => {
  const noAuth = await authVerifyHandler(
    new Request('https://example.netlify.app/api/auth/verify', { method: 'GET' })
  );
  assert.equal(noAuth.status, 401);

  const forged = await authVerifyHandler(
    new Request('https://example.netlify.app/api/auth/verify', {
      method: 'GET',
      headers: { Authorization: 'Bearer invalid.jwt.signature' },
    })
  );
  assert.equal(forged.status, 401);
});

test('Netlify Function /api/ai/status reports server-side AI config without exposing keys', async () => {
  const res = await aiStatusHandler(
    new Request('https://example.netlify.app/api/ai/status', { method: 'GET' })
  );
  assert.equal(res.status, 200);
  const bodyText = await res.text();
  assert.equal(bodyText.includes('AIza'), false);
  const parsed = JSON.parse(bodyText) as Record<string, unknown>;
  assert.equal(typeof parsed.configured, 'boolean');
  assert.equal(typeof parsed.message, 'string');
});

test('Netlify Function /api/ai/generate enforces auth in official mode and rejects invalid HTTP methods', async () => {
  const wrongMethod = await aiGenerateHandler(
    new Request('https://example.netlify.app/api/ai/generate', { method: 'GET' })
  );
  assert.equal(wrongMethod.status, 405);

  const missingToken = await aiGenerateHandler(
    new Request('https://example.netlify.app/api/ai/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-Mode': 'firebase',
      },
      body: JSON.stringify({ prompt: 'Soạn kế hoạch tuần' }),
    })
  );
  assert.equal(missingToken.status, 401);

  const forgedToken = await aiGenerateHandler(
    new Request('https://example.netlify.app/api/ai/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-Mode': 'firebase',
        Authorization: 'Bearer fake.token.value',
      },
      body: JSON.stringify({ prompt: 'Soạn kế hoạch tuần' }),
    })
  );
  assert.equal(forgedToken.status, 401);
});

test('Child PII guardrail blocks student DOBs, phones, and 12-digit IDs', () => {
  assert.notEqual(detectChildPiiRisk('HS 1: 12/05/2016, HS 2: 20/08/2017'), null);
  assert.notEqual(detectChildPiiRisk('CCCD: 038216001234'), null);
  assert.equal(detectChildPiiRisk('Tổng số 376 đội viên và 695 nhi đồng năm học 2026-2027'), null);
});
