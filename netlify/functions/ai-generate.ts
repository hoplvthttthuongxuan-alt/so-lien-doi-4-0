import { handleAiGenerate } from './_lib/backendCore.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method Not Allowed' }, { status: 405 });
  }
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Dữ liệu gửi lên không đúng định dạng JSON.' }, { status: 400 });
  }

  const clientIp =
    req.headers.get('x-nf-client-connection-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';

  const result = await handleAiGenerate({
    authorizationHeader: req.headers.get('authorization'),
    appModeHeader: req.headers.get('x-app-mode'),
    clientIp,
    body,
  });

  return Response.json(result.body, {
    status: result.status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
