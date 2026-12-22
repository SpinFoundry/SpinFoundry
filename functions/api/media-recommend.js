// Cloudflare Pages Function: /api/media-recommend
// Personalized AI recommendations & advisor for MaMédiathèque powered by DeepSeek (DEEPSEEK_API env var).

const VALID_TYPES = new Set(['all', 'movie', 'tv', 'anime', 'book', 'game']);
const TYPE_LABELS_FR = {
  all: 'tous types confondus (film, série, anime, livre, jeu vidéo)',
  movie: 'film',
  tv: 'série TV',
  anime: 'anime',
  book: 'livre',
  game: 'jeu vidéo'
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-DeepSeek-Key',
      'Cache-Control': 'no-store'
    }
  });
}

function getServerDeepSeekKey(context) {
  return String(
    context.env?.DEEPSEEK_API ||
    context.env?.DEEPSEEK_API_KEY ||
    context.env?.DEEPSEEK_KEY ||
    ''
  ).trim();
}

function getDeepSeekKey(context) {
  const headerKey = (context.request.headers.get('X-DeepSeek-Key') || '').trim();
  return headerKey || getServerDeepSeekKey(context);
}

function sanitizeJsonString(raw) {
  let s = String(raw || '').trim();
  if (s.startsWith('```')) {
    s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return s;
}

export async function onRequestOptions() {
  return jsonResponse({ ok: true });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  if (url.searchParams.get('action') === 'config') {
    return jsonResponse({
      ok: true,
      hasDeepSeekKey: Boolean(getServerDeepSeekKey(context)),
      hasSteamKey: Boolean(context.env?.STEAM_API_KEY || context.env?.STEAM_KEY)
    });
  }
  return jsonResponse({ ok: true });
}

export async function onRequestPost(context) {
  const apiKey = getDeepSeekKey(context);
  if (!apiKey) {
    return jsonResponse({
      ok: false,
      needsKey: 'deepseek',
      error: 'Clé DeepSeek non configurée. Vérifie la variable DEEPSEEK_API dans Cloudflare Pages ou renseigne-la dans les Réglages.'
    }, 401);
  }

  try {
    const body = await context.request.json();
    const mode = body?.mode === 'backlog' ? 'backlog' : 'discover';
    const targetType = VALID_TYPES.has(body?.mediaType) ? body.mediaType : 'all';
    const mood = String(body?.mood || '').trim().slice(0, 600);
    const subscriptions = Array.isArray(body?.subscriptions) ? body.subscriptions.slice(0, 15) : [];
    const profile = body?.profile && typeof body.profile === 'object' ? body.profile : {};

    const loved = Array.isArray(profile.loved) ? profile.loved.slice(0, 40) : [];
    const liked = Array.isArray(profile.liked) ? profile.liked.slice(0, 30) : [];
    const disliked = Array.isArray(profile.disliked) ? profile.disliked.slice(0, 20) : [];
    const recent = Array.isArray(profile.recent) ? profile.recent.slice(0, 20) : [];
    const excludedTitles = Array.isArray(profile.excludedTitles) ? profile.excludedTitles.slice(0, 250) : [];
    const wishlistCandidates = Array.isArray(profile.wishlistCandidates) ? profile.wishlistCandidates.slice(0, 80) : [];

    const fmtList = (arr) => (arr.length ? arr.map((x) => `- ${x}`).join('\n') : '(aucun)');

    let systemPrompt = '';
    let userPrompt = '';

    if (mode === 'backlog') {
      if (!wishlistCandidates.length) {
        return jsonResponse({
          ok: false,
          error: 'Aucun média dans ta liste « À découvrir / En cours » correspondant à ce filtre.'
        }, 400);
      }

      systemPrompt = [
        'Tu es un conseiller culturel exigeant, passionné et perspicace (films, séries, anime, livres, jeux vidéo).',
        'L\'utilisateur veut choisir quoi lancer PARMI sa propre bibliothèque (wishlist / en cours).',
        'Tu DOIS recommander UNIQUEMENT des œuvres présentes dans la liste des candidats fournie, en recopiant EXACTEMENT leur `id`.',
        'Réponds exclusivement en JSON valide en français, sans texte autour.'
      ].join(' ');

      userPrompt = [
        `Type souhaité : ${TYPE_LABELS_FR[targetType]}.`,
        mood ? `Envie / humeur / contrainte du moment : "${mood}".` : 'Envie du moment : propose le meilleur choix selon son profil de goût.',
        subscriptions.length ? `Abonnements streaming actifs (FR) : ${subscriptions.join(', ')}.` : '',
        '',
        'Œuvres adorées (4.5-5/5 ou coups de cœur) :',
        fmtList(loved),
        '',
        'Œuvres moins aimées (≤ 2.5/5) :',
        fmtList(disliked),
        '',
        'Candidats disponibles dans SA bibliothèque (choisis 3 à 5 œuvres parmi cette liste uniquement) :',
        wishlistCandidates.map((c) => `- [id=${c.id}] (${c.type}) ${c.title}${c.year ? ` (${c.year})` : ''}${c.rating ? ` [note publique ${c.rating}/10]` : ''}${c.subs ? ` [dispo: ${c.subs}]` : ''}${c.tags ? ` [tags: ${c.tags}]` : ''}`).join('\n'),
        '',
        'Format JSON attendu :',
        '{',
        '  "summary": "1-2 phrases d\'analyse directe sur le choix idéal maintenant",',
        '  "recommendations": [',
        '    {',
        '      "id": "id EXACT du candidat",',
        '      "title": "titre exact",',
        '      "mediaType": "movie|tv|anime|book|game",',
        '      "pitch": "accroche sans spoiler (1-2 phrases)",',
        '      "reason": "pourquoi ça colle parfaitement à ses goûts et son envie du moment",',
        '      "similarTo": ["1-2 œuvres qu\'il a aimées"]',
        '    }',
        '  ]',
        '}'
      ].filter(Boolean).join('\n');
    } else {
      systemPrompt = [
        'Tu es un conseiller culturel exigeant, pointu et sans cliché (films, séries, anime, livres, jeux vidéo).',
        'Analyse finement le profil de goût de l\'utilisateur (ses notes élevées, ses reviews, ce qu\'il a moins aimé) et propose 6 nouvelles découvertes qui ne sont PAS dans sa bibliothèque.',
        'Évite les œuvres déjà listées dans la section à exclure. Varie intelligemment les angles (un incontournable s\'il est pertinent, et surtout des pépites ciblées qui matchent vraiment ses obsessions).',
        'Utilise les vrais titres officiels (en français ou titre original reconnu sur TMDB/AniList/Google Books/Steam) et des années exactes.',
        'Réponds exclusivement en JSON valide en français, sans markdown ni texte autour.'
      ].join(' ');

      userPrompt = [
        `Type demandé : ${TYPE_LABELS_FR[targetType]}.`,
        mood ? `Envie / demande précise de l'utilisateur : "${mood}".` : 'Aucune contrainte particulière — surprends-le avec des recommandations ultra ciblées selon ses goûts.',
        subscriptions.length ? `Abonnements actifs (FR) : ${subscriptions.join(', ')}.` : '',
        '',
        'Œuvres adorées (4.5-5/5, favoris & extraits d\'avis) :',
        fmtList(loved),
        '',
        'Œuvres bien aimées (3.5-4/5) :',
        fmtList(liked),
        '',
        'Œuvres décevantes / moins aimées (≤ 2.5/5 — à éviter en style/défauts similaires) :',
        fmtList(disliked),
        '',
        'Récemment terminées :',
        fmtList(recent),
        '',
        excludedTitles.length ? `Œuvres déjà connues / dans sa bibliothèque (NE PAS les proposer) : ${excludedTitles.join(' | ')}` : '',
        '',
        'Format JSON attendu :',
        '{',
        '  "summary": "2 phrases de lecture de son profil de goût et de la logique des recommandations",',
        '  "recommendations": [',
        '    {',
        '      "title": "Titre exact de l\'œuvre",',
        '      "originalTitle": "Titre original si différent",',
        '      "mediaType": "movie|tv|anime|book|game",',
        '      "year": 2021,',
        '      "creator": "Réalisateur / Auteur / Studio",',
        '      "pitch": "Résumé accrocheur sans spoiler (1-2 phrases)",',
        '      "reason": "Lien concret avec ses coups de cœur, ses avis ou sa demande",',
        '      "similarTo": ["1-2 titres de son profil"]',
        '    }',
        '  ]',
        '}'
      ].filter(Boolean).join('\n');
    }

    const upstream = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: mode === 'backlog' ? 0.5 : 0.75,
        max_tokens: 1800,
        response_format: { type: 'json_object' }
      })
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      let msg = `HTTP ${upstream.status}`;
      try {
        const parsedErr = JSON.parse(errText);
        msg = parsedErr?.error?.message || parsedErr?.message || msg;
      } catch (_) {}
      return jsonResponse({ ok: false, error: `DeepSeek API : ${msg}` }, upstream.status === 401 ? 401 : 502);
    }

    const data = await upstream.json();
    const rawContent = data?.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(sanitizeJsonString(rawContent));
    const recs = Array.isArray(parsed.recommendations) ? parsed.recommendations : [];

    return jsonResponse({
      ok: true,
      mode,
      model: data?.model || 'deepseek-chat',
      summary: String(parsed.summary || '').trim(),
      recommendations: recs.slice(0, 8)
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err.message || 'Erreur lors de la génération des recommandations IA.'
    }, 500);
  }
}
