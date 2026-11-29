import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/lib/server/security';
import { myData } from '@/lib/server/mypageStore';
import { MY_COOKIE, MY_SECRET, maskPhone } from '@/lib/mypage';

/** 로그인한 고객 본인의 내용만 돌려준다 (번호는 일부 가려서). 로그아웃은 DELETE */
function who(req: NextRequest): string | null {
  const p = verifyToken<{ role: string; phone: string; exp: number }>(req.cookies.get(MY_COOKIE)?.value, MY_SECRET);
  return p && p.role === 'customer' && p.exp > Date.now() && /^010\d{8}$/.test(p.phone) ? p.phone : null;
}

export async function GET(req: NextRequest) {
  const phone = who(req);
  if (!phone) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  try {
    return NextResponse.json({ phone: maskPhone(phone), ...(await myData(phone)) }, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'SERVER_ERROR' }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(MY_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}
