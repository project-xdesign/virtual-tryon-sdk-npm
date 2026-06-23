import { test, mock } from 'node:test';
import assert from 'node:assert';
import { VTONClient } from '../src/client';
import { InvalidAPIKeyError, InsufficientCreditsError } from '../src/errors';

test('VTONClient Initialization', () => {
  const client = new VTONClient({ apiKey: 'smd_live_123' });
  assert.strictEqual(client.apiKey, 'smd_live_123');
  assert.strictEqual(client.baseUrl, 'https://apisdk.snapmydesign.com/api/v1');
});

test('VTONClient default environment variables', () => {
  process.env.SMD_API_KEY = 'env_key_smd';
  const client = new VTONClient();
  assert.strictEqual(client.apiKey, 'env_key_smd');
  delete process.env.SMD_API_KEY;
});

test('VTONClient throws error if apiKey missing on try-on', async () => {
  const client = new VTONClient();
  await assert.rejects(
    client.generateTryOn({
      model_name: 'fast',
      inputClothesImageUrls: ['https://images.pexels.com/photos/8532616/pexels-photo-8532616.jpeg'],
      inputPersonImageUrls: ['https://images.pexels.com/photos/13640704/pexels-photo-13640704.jpeg']
    }),
    InvalidAPIKeyError
  );
});

test('VTONClient healthCheck makes correct request', async (t) => {
  const mockFetch = mock.fn(async (url: string, options: any) => {
    assert.strictEqual(url, 'https://apisdk.snapmydesign.com/api/v1/vton');
    assert.strictEqual(options.method, 'GET');
    return new Response(
      JSON.stringify({
        status: 200,
        message: 'success',
        mode: 'vton service',
        data: [],
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  });

  const originalFetch = globalThis.fetch;
  globalThis.fetch = mockFetch as any;

  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const client = new VTONClient();
  const res = await client.healthCheck();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.message, 'success');
  assert.strictEqual(mockFetch.mock.callCount(), 1);
});

test('VTONClient handles custom exceptions (e.g. InsufficientCreditsError)', async (t) => {
  const mockFetch = mock.fn(async () => {
    return new Response(
      JSON.stringify({
        detail: 'Credit balance is lower than the model credit cost.',
      }),
      {
        status: 501,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  });

  const originalFetch = globalThis.fetch;
  globalThis.fetch = mockFetch as any;

  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const client = new VTONClient({ apiKey: 'smd_live_test' });
  await assert.rejects(
    client.generateTryOn({
      model_name: 'quality',
      inputClothesImageUrls: ['https://example.com/dress.jpg'],
    }),
    InsufficientCreditsError
  );
});

test('VTONClient uploadImages appends resolution parameter to FormData', async (t) => {
  const mockFetch = mock.fn(async (url: string, options: any) => {
    assert.strictEqual(url, 'https://apisdk.snapmydesign.com/api/v1/vton/upload');
    assert.strictEqual(options.method, 'POST');
    assert.ok(options.body instanceof FormData);
    assert.strictEqual(options.body.get('resolution'), '500');
    assert.strictEqual(options.body.get('userId'), 'user_123');
    return new Response(
      JSON.stringify({
        success: true,
        statusCode: 200,
        message: 'Upload successful',
        uploaded: [{ id: '1', url: 'https://example.com/1.jpg' }],
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  });

  const originalFetch = globalThis.fetch;
  globalThis.fetch = mockFetch as any;

  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const client = new VTONClient({ apiKey: 'smd_live_test' });
  const dummyFile = new Blob(['content'], { type: 'image/jpeg' });
  const res = await client.uploadImages('user_123', [dummyFile], 500);

  assert.strictEqual(res.success, true);
  assert.strictEqual(mockFetch.mock.callCount(), 1);
});

