import { NextResponse } from 'next/server';
import { clientIp, rateLimit, signToken } from '@/lib/server/security';
import { verifyOtp } from '@/lib/server/mypageStore';
import { MY_COOKIE, MY_SECRET, MY_SESSION_MS, isPhone } from '@/lib/mypage';

/** 인증번호 확인 → 맞으면 30분짜리 로그인 쿠키를 준다 */
export async function POST(req: Request) {
  if (!rateLimit(`my-verify:${clientIp(req)}`, 20, 10 * 60 * 1000)) return NextResponse.json({ error: 'RATE_LIMITED' }, { status: 429 });
  const body = await req.json().catch(() => null);
  const phone = String(body?.phone ?? '').replace(/\D/g, '');
  const code = String(body?.code ?? '').replace(/\D/g, '');
  if (!isPhone(phone) || code.length !== 6) return NextResponse.json({ error: 'BAD_REQUEST' }, { status: 400 });
  if (!rateLimit(`my-verify-phone:${phone}`, 10, 10 * 60 * 1000)) return NextResponse.json({ error: 'RATE_LIMITED' }, { status: 429 });
  if (!(await verifyOtp(phone, code))) return NextResponse.json({ error: 'WRONG_CODE' }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(MY_COOKIE, signToken({ role: 'customer', phone, exp: Date.now() + MY_SESSION_MS }, MY_SECRET), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MY_SESSION_MS / 1000,
  });
  return res;
}
