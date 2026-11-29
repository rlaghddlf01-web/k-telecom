import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequest } from '@/lib/server/adminAuth';
import { isSupabaseConfigured } from '@/lib/server/supabaseAdmin';
import { notifyNotSubscriber } from '@/lib/server/rechargeNotify';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** POST { id } → 그 충전 요청 고객에게 "프리티 가입 번호가 아님" 문자를 보낸다 (관리자만) */
export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body.id !== 'string' || !UUID_RE.test(body.id)) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  if (!isSupabaseConfigured()) return NextResponse.json({ error: 'Storage not configured' }, { status: 503 });
  const result = await notifyNotSubscriber(body.id);
  return NextResponse.json(result, { status: result.success ? 200 : result.error === 'NOT_FOUND' ? 404 : 502 });
}
