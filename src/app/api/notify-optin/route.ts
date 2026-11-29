import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/server/security';
import { saveOptin } from '@/lib/server/optinStore';
import { isLang } from '@/lib/langs';

/** 가입 진행 문자 신청: 번호, 언어, 동의만 받는다. 같은 곳에서 너무 자주 부르면 막는다. */
export async function POST(req: Request) {
  if (!rateLimit(`optin:${clientIp(req)}`, 6, 10 * 60 * 1000)) return NextResponse.json({ error: 'RATE_LIMITED' }, { status: 429 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'BAD_REQUEST' }, { status: 400 });
  const phone = String(body.phone ?? '').replace(/\D/g, '');
  if (!/^010\d{8}$/.test(phone)) return NextResponse.json({ error: 'BAD_PHONE' }, { status: 400 });
  if (body.consent !== true) return NextResponse.json({ error: 'NO_CONSENT' }, { status: 400 });
  const lang = isLang(body.lang) ? body.lang : 'ko';
  if (!rateLimit(`optin-phone:${phone}`, 5, 60 * 60 * 1000)) return NextResponse.json({ error: 'RATE_LIMITED' }, { status: 429 });
  const ok = await saveOptin(phone, lang);
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'SAVE_FAILED' }, { status: 500 });
}
