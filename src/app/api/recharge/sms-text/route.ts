import { NextResponse } from 'next/server';
import { workerGuard } from '@/lib/server/workerAuth';
import { translateTexts } from '@/lib/server/translate';
import { SMS_BASE } from '@/lib/smsTexts';
import { DEFAULT_LANG, isLang } from '@/lib/langs';

/**
 * 충전 도우미가 고객에게 문자를 보내기 전에 받아 가는 "고객 언어로 번역한 문구".
 * GET ?key=not_member|opened&lang=vi → { text }   (한국어이거나 번역을 못 구하면 한국어 원문)
 */
export async function GET(req: Request) {
  const blocked = workerGuard(req, 'sms-text');
  if (blocked) return blocked;
  const url = new URL(req.url);
  const key = url.searchParams.get('key') ?? '';
  const base = SMS_BASE[key];
  if (!base) return NextResponse.json({ error: 'BAD_KEY' }, { status: 400 });
  const langParam = url.searchParams.get('lang');
  const lang = isLang(langParam) ? langParam : DEFAULT_LANG;
  let text = base;
  try {
    const map = await translateTexts([base], lang);
    text = map[base] ?? base;
  } catch {
    /* 번역에 실패하면 한국어 원문을 보낸다 */
  }
  if (base.includes('{number}') && !text.includes('{number}')) text = `${text} {number}`;
  return NextResponse.json({ text, lang: text === base ? DEFAULT_LANG : lang });
}
