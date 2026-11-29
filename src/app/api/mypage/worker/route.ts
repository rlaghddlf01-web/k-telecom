import { NextResponse } from 'next/server';
import { workerGuard } from '@/lib/server/workerAuth';
import { isSupabaseConfigured } from '@/lib/server/supabaseAdmin';
import { markOtpSent, pendingOtps, upsertMembers } from '@/lib/server/mypageStore';
import type { MemberInfo } from '@/lib/mypage';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const str = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

/**
 * 충전 도우미(사장님 PC)가 쓰는 주소 (마이페이지).
 * GET  → { pending: [{ id, phone, code, lang }] }   보낼 인증번호
 * POST { sent: [id…] }                              문자를 보낸 인증번호 표시 (원문은 지우고 암호화한 값만 남긴다)
 * POST { members: [{ phone, kind, carrier, plan, openedAt, status, cancelledAt }] }  판매점 가입자현황 내용 저장
 */
export async function GET(req: Request) {
  const blocked = workerGuard(req, 'mypage-worker');
  if (blocked) return blocked;
  if (!isSupabaseConfigured()) return NextResponse.json({ pending: [] });
  try {
    return NextResponse.json({ pending: await pendingOtps() });
  } catch {
    return NextResponse.json({ error: 'SERVER_ERROR' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const blocked = workerGuard(req, 'mypage-worker');
  if (blocked) return blocked;
  if (!isSupabaseConfigured()) return NextResponse.json({ error: 'STORAGE_NOT_CONFIGURED' }, { status: 503 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'BAD_REQUEST' }, { status: 400 });
  try {
    if (Array.isArray(body.sent)) {
      for (const id of body.sent.slice(0, 20)) if (typeof id === 'string' && UUID_RE.test(id)) await markOtpSent(id);
      return NextResponse.json({ success: true });
    }
    if (Array.isArray(body.members)) {
      const rows = body.members.map((m: Record<string, unknown>) => ({
        phone: str(m.phone, 20).replace(/\D/g, ''),
        info: { kind: str(m.kind, 10), carrier: str(m.carrier, 20), plan: str(m.plan, 80), openedAt: str(m.openedAt, 20), status: str(m.status, 20), cancelledAt: str(m.cancelledAt, 20) } as MemberInfo,
      }));
      return NextResponse.json({ success: true, saved: await upsertMembers(rows) });
    }
    return NextResponse.json({ error: 'BAD_REQUEST' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'SERVER_ERROR' }, { status: 500 });
  }
}
