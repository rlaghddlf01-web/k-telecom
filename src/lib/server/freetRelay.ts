import 'server-only';
import { langFromGoogle } from '@/lib/freet';
import { HELP_RUNTIME, helpConfig, helpTexts } from '@/lib/freetHelp';
import { translateTexts } from '@/lib/server/translate';
import { dictionaryOf } from '@/lib/dictionaries';
import type { Lang } from '@/lib/langs';

/**
 * 프리티 셀프개통 화면 중계 (freet-proxy/server.js 를 사이트에 올릴 수 있게 옮긴 것).
 *
 * - 사이트 본체와 다른 주소(NEXT_PUBLIC_FREET_RELAY_HOST)로 들어온 요청만 중계한다. 본체 주소에서는 열리지 않는다.
 *   주소가 다르므로 사이트 쿠키(관리자 로그인 등)는 프리티로 가지 않는다.
 * - 프리티 가입 화면(agent.freet.co.kr)과 서버 요청 주소(agentapi.freet.co.kr)만 중계한다. 다른 주소는 허용하지 않는다.
 * - 요청·응답의 내용(본문, 쿠키, 주소 뒤 값)은 저장하거나 기록하지 않는다.
 * - 화면에 구글 번역(웹사이트 번역기)을 붙여서 주소에 ?tl=vi 처럼 언어를 주면 그 언어로 보여 준다.
 * - 환경변수가 없으면 꺼져 있다. 실제 고객에게 켜기 전에 프리티 허락이 필요하다.
 */
const SITE = 'agent.freet.co.kr';
const API = 'agentapi.freet.co.kr';
const API_PREFIX = '/__api';

export const relayHost = () => process.env.NEXT_PUBLIC_FREET_RELAY_HOST ?? '';

/** 이 요청이 중계 주소로 들어온 것인지 */
export const isRelayRequest = (req: Request) => {
  const host = relayHost();
  return Boolean(host) && req.headers.get('host') === host;
};

const proto = (host: string) => (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https');

/** 프리티 주소를 중계 주소로 바꾼다 (서버 요청 주소는 /__api 경로로) */
function rewrite(body: string, host: string): string {
  const origin = `${proto(host)}://${host}`;
  const escaped = origin.replace(/\//g, '\\/'); // JSON 안에서는 https:\/\/ 꼴로 적혀 있다
  return body
    .replace(/https?:\\\/\\\/agentapi\.freet\.co\.kr/g, `${escaped}${API_PREFIX}`)
    .replace(/https?:\/\/agentapi\.freet\.co\.kr/g, `${origin}${API_PREFIX}`)
    .replace(/https?:\\\/\\\/agent\.freet\.co\.kr/g, escaped)
    .replace(/https?:\/\/agent\.freet\.co\.kr/g, origin)
    .replace(/\/\/agent\.freet\.co\.kr/g, `//${host}`);
}

/** HTML 에 구글 번역을 붙인다: 쿠키 googtrans 로 언어를 정해 두면 구글 번역기가 불러지자마자 번역한다 */
function injectTranslate(html: string): string {
  const head = `
<script>
(function () {
  try {
    var q = new URLSearchParams(location.search);
    var tl = q.get('tl') || sessionStorage.getItem('ft_tl');
    if (tl && /^[a-zA-Z-]{2,8}$/.test(tl)) {
      sessionStorage.setItem('ft_tl', tl);
      document.cookie = 'googtrans=/ko/' + tl + '; path=/';
    }
  } catch (e) {}
})();
function ftGoogleInit() { new google.translate.TranslateElement({ pageLanguage: 'ko', autoDisplay: false }, 'ft_gt'); }
// 우리 사이트에서 고른 요금제를 프리티 요금제 화면에서 미리 선택해 둔다 (주소의 ftplan=이름&ftnet=통신망). 다음 단계로는 넘어가지 않는다.
(function () {
  try {
    var q = new URLSearchParams(location.search);
    if (q.get('ftplan')) { sessionStorage.setItem('ft_plan', q.get('ftplan')); sessionStorage.setItem('ft_net', q.get('ftnet') || ''); }
    var plan = sessionStorage.getItem('ft_plan');
    if (!plan || location.pathname.indexOf('/self/feeSel') !== 0) return;
    var net = sessionStorage.getItem('ft_net') || '';
    var norm = function (s) { return String(s).toLowerCase().replace(/freet|mbps|[^0-9a-z가-힣+.]/g, ''); };
    var want = norm(plan), tries = 0, done = false;
    var timer = setInterval(function () {
      if (done || ++tries > 80) return clearInterval(timer);
      var items = document.querySelectorAll('.plan-item');
      for (var i = 0; i < items.length; i++) {
        var nameEl = items[i].querySelector('.name'), flag = items[i].querySelector('.flag-type');
        if (!nameEl) continue;
        var have = norm(nameEl.textContent);
        var netOk = !net || !flag || flag.textContent.trim().toUpperCase().indexOf(net.toUpperCase().replace('LGU+', 'LG')) === 0 || flag.textContent.toUpperCase().indexOf(net.toUpperCase()) >= 0;
        if (netOk && have && (have === want || have.indexOf(want) >= 0 || want.indexOf(have) >= 0) && Math.abs(have.length - want.length) <= 4) {
          var radio = items[i].querySelector('input[name=svcGroup]');
          if (radio && !radio.checked) radio.click();
          items[i].scrollIntoView({ block: 'center' });
          items[i].style.outline = '3px solid #ff0066';
          done = true; clearInterval(timer); return;
        }
      }
      var more = [].slice.call(document.querySelectorAll('a,button')).find(function (a) { return a.offsetWidth && /더보기|더 보기/.test(a.textContent); });
      if (more) more.click();
    }, 700);
  } catch (e) {}
})();
</script>
<script src="https://translate.google.com/translate_a/element.js?cb=ftGoogleInit" async></script>
<style>.goog-te-banner-frame, .skiptranslate iframe { display: none !important } body { top: 0 !important }</style>`;
  return html
    // 프리티가 넣어 둔 번역 스크립트는 구글 번역기와 겹치지 않게 뺀다
    .replace(/<script[^>]+cdn\.gtranslate\.net[^>]*><\/script>/gi, '')
    .replace(/<\/head>/i, `${head}\n</head>`)
    .replace(/<body([^>]*)>/i, `<body$1><div id="ft_gt" style="display:none"></div>`);
}

/** 고객 언어: 주소의 tl 값, 없으면 구글 번역 쿠키(googtrans=/ko/vi) */
function customerLang(req: Request, tl: string | null): Lang | undefined {
  const fromCookie = /(?:^|;\s*)googtrans=\/ko\/([a-zA-Z-]+)/.exec(req.headers.get('cookie') ?? '')?.[1];
  const lang = langFromGoogle(tl || fromCookie || '');
  return lang && lang !== 'ko' ? lang : undefined;
}

/** 화면에 도움말(말풍선, 용어 풀이)을 고객 언어로 얹는다. 번역이 늦으면 도움말 없이 보여 준다 */
async function injectHelp(html: string, req: Request, path: string, tl: string | null): Promise<string> {
  const lang = customerLang(req, tl);
  if (!lang) return html;
  try {
    const map = await Promise.race([translateTexts(helpTexts(path), lang), new Promise<Record<string, string>>((_, rej) => setTimeout(() => rej(new Error('slow')), 9000))]);
    // translateTexts 는 사이트 사전에 있는 글을 건너뛰므로(화면의 t() 가 처리), 중계에서는 사전에서 직접 채운다
    const dict = dictionaryOf(lang);
    for (const s of helpTexts(path)) if (!map[s] && dict[s]) map[s] = dict[s];
    const cfg = JSON.stringify(helpConfig(path, map, lang === 'ur')).replace(/</g, '\\u003c');
    return html.replace(/<\/body>/i, `<script>window.__ftHelp=${cfg};</script><script>${HELP_RUNTIME}</script></body>`);
  } catch {
    return html;
  }
}

const FORWARD_HEADERS =['accept', 'accept-language', 'content-type', 'user-agent', 'x-requested-with', 'authorization', 'cache-control'];

export async function relayFreet(req: Request, pathParts: string[]): Promise<Response> {
  const host = relayHost();
  if (!host || !isRelayRequest(req)) return new Response('Not found', { status: 404 });

  const incoming = new URL(req.url);
  const rawPath = `/${pathParts.join('/')}`;
  const isApi = rawPath === API_PREFIX || rawPath.startsWith(`${API_PREFIX}/`);
  const upstreamHost = isApi ? API : SITE;
  const path = isApi ? rawPath.slice(API_PREFIX.length) || '/' : rawPath;

  // 번역 언어 값(tl)은 프리티로 보내지 않는다
  const params = new URLSearchParams(incoming.search);
  params.delete('tl');
  params.delete('ftplan'); // 우리 쪽에서만 쓰는 값은 프리티로 보내지 않는다
  params.delete('ftnet');
  const query = params.toString();
  const target = `https://${upstreamHost}${path}${query ? `?${query}` : ''}`;

  const headers = new Headers();
  for (const name of FORWARD_HEADERS) {
    const v = req.headers.get(name);
    if (v) headers.set(name, v);
  }
  const cookie = (req.headers.get('cookie') ?? '')
    .split(/;\s*/)
    .filter((c) => c && !c.startsWith('googtrans='))
    .join('; ');
  if (cookie) headers.set('cookie', cookie);
  headers.set('origin', `https://${SITE}`);
  const referer = req.headers.get('referer');
  if (referer) headers.set('referer', referer.replace(/^https?:\/\/[^/]+/, `https://${SITE}`));

  const hasBody = !['GET', 'HEAD'].includes(req.method);
  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      redirect: 'manual',
    });
  } catch {
    return new Response('relay error', { status: 502 });
  }

  const out = new Headers();
  upstream.headers.forEach((value, key) => {
    const k = key.toLowerCase();
    // 화면을 우리 주소 안에서 보이게 하려고 막는 헤더를 뺀다. 본문을 고쳐 보내므로 길이·압축 정보도 뺀다.
    if (['x-frame-options', 'content-security-policy', 'content-length', 'content-encoding', 'transfer-encoding', 'strict-transport-security', 'set-cookie', 'connection'].includes(k)) return;
    out.set(key, value);
  });
  for (const c of upstream.headers.getSetCookie()) {
    out.append('set-cookie', c.replace(/;\s*Domain=[^;]*/i, '').replace(/;\s*SameSite=[^;]*/i, '; SameSite=Lax'));
  }
  const location = upstream.headers.get('location');
  if (location) out.set('location', rewrite(location, host));
  out.set('x-robots-tag', 'noindex, nofollow');

  const type = upstream.headers.get('content-type') ?? '';
  if (!/text\/|javascript|json|xml/.test(type)) {
    return new Response(upstream.body, { status: upstream.status, headers: out });
  }
  let body = rewrite(await upstream.text(), host);
  if (/text\/html/.test(type)) {
    body = injectTranslate(body);
    body = await injectHelp(body, req, rawPath, incoming.searchParams.get('tl'));
  }
  return new Response(body, { status: upstream.status, headers: out });
}
