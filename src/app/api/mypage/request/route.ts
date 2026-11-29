import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/server/security';
import { isSupabaseConfigured } from '@/lib/server/supabaseAdmin';
import { createOtp, knownPhone } from '@/lib/server/mypageStore';
import { isPhone } from '@/lib/mypage';
import { isLang } from '@/lib/langs';

/**
 * 인증번호 요청. 우리 기록에 있는 번호에만 실제로 만들고, 번호가 있든 없든 똑같이 {ok:true} 로 답해서
 * 남의 번호가 가입자인지 알아내지 못하게 한다. 문자는 사장님 PC 의 충전 도우미가 보낸다.
 */
export async function POST(req: Request) {
  if (!rateLimit(`my-req:${clientIp(req)}`, 8, 10 * 60 * 1000)) return NextResponse.json({ error: 'RATE_LIMITED' }, { status: 429 });
  const body = await req.json().catch(() => null);
  const phone = String(body?.phone ?? '').replace(/\D/g, '');
  if (!isPhone(phone)) return NextResponse.json({ error: 'BAD_PHONE' }, { status: 400 });
  if (!rateLimit(`my-req-phone:${phone}`, 3, 10 * 60 * 1000)) return NextResponse.json({ error: 'RATE_LIMITED' }, { status: 429 });
  if (isSupabaseConfigured() && (await knownPhone(phone))) await createOtp(phone, isLang(body?.lang) ? body.lang : 'ko');
  return NextResponse.json({ ok: true });
}
