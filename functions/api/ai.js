// Cloudflare Pages Function: /api/ai
// Stateless proxy to DeepSeek API to avoid browser CORS issues.
// Never logs or persists the user's API key.

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-DeepSeek-Key',
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestOptions() {
  return jsonResponse({ ok: true });
}

export async function onRequestPost(context) {
  const apiKey = (context.request.headers.get('X-DeepSeek-Key') || '').trim();
  if (!apiKey) {
    return jsonResponse({ error: 'Clé API DeepSeek manquante (en-tête X-DeepSeek-Key).' }, 401);
  }

  try {
    const body = await context.request.json();
    const prompt = String(body?.prompt || '').trim();
    const model = String(body?.model || 'deepseek-chat').trim();
    const jsonMode = body?.jsonMode !== false;

    if (!prompt) {
      return jsonResponse({ error: 'Prompt manquant.' }, 400);
    }

    const payload = {
      model,
      messages: [
        {
          role: 'system',
          content: jsonMode
            ? 'Tu es un chef cuisinier gastronomique et nutritionniste bienveillant. Réponds exclusivement en JSON valide.'
            : 'Tu es un assistant concis.'
        },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 1200
    };

    if (jsonMode) {
      payload.response_format = { type: 'json_object' };
    }

    const upstream = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!upstream.ok) {
      const errText = await upstream.text();
      let msg = `HTTP ${upstream.status}`;
      try {
        const parsed = JSON.parse(errText);
        msg = parsed?.error?.message || parsed?.message || msg;
      } catch (_) {}
      return jsonResponse({ error: `DeepSeek API : ${msg}` }, upstream.status);
    }

    const data = await upstream.json();
    const content = data?.choices?.[0]?.message?.content || '';
    return jsonResponse({ response: content, model: data?.model || model });
  } catch (err) {
    return jsonResponse({ error: err.message || 'Erreur proxy DeepSeek' }, 500);
  }
}
