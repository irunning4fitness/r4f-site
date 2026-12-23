// Modelo fijado aquí (no en el navegador). Si Anthropic retira el modelo, se cambia solo esta línea.
const MODEL = 'claude-sonnet-5-6';
const MAX_TOKENS = 16000;
// Solo el coach con sesión iniciada puede usar el proxy (se verifica con Supabase Auth).
const SUPABASE_URL = 'https://prrznnyrjsllklhtlpuv.supabase.co';
const SUPABASE_PUBLIC_KEY = 'sb_publishable_EEaVS0iNzEhkg7whEWuwYw_wJsPvz_o';
const COACH_EMAIL = 'headcoach@running4fit.com';
const ALLOWED_ORIGINS = [
  'https://coach.running4fit.com',
  'https://tourmaline-tanuki-3cfc8e.netlify.app'
];

export default async function handler(request, context) {
  const origin = request.headers.get('Origin') || '';
  if (!ALLOWED_ORIGINS.includes(origin)) {
    return new Response(JSON.stringify({ error: 'Origen no permitido' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const auth = request.headers.get('Authorization') || '';
  let email = '';
  try {
    const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { 'apikey': SUPABASE_PUBLIC_KEY, 'Authorization': auth }
    });
    if (u.ok) email = ((await u.json()).email || '').toLowerCase();
  } catch (e) {}
  if (email !== COACH_EMAIL) {
    return new Response(JSON.stringify({ error: 'Inicia sesión como coach' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'API key no configurada en el servidor' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Body inválido' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  body.model = MODEL;
  body.max_tokens = Math.min(Number(body.max_tokens) || 4000, MAX_TOKENS);

  const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify(body)
  });

  return new Response(anthropicResponse.body, {
    status: anthropicResponse.status,
    headers: {
      'Content-Type': anthropicResponse.headers.get('Content-Type') || 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}
