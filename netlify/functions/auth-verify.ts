import { handleAuthVerify } from './_lib/backendCore.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method Not Allowed' }, { status: 405 });
  }
  const result = await handleAuthVerify(req.headers.get('authorization'));
  return Response.json(result.body, {
    status: result.status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
