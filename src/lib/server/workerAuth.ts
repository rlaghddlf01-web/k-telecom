import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import { clientIp, rateLimit } from '@/lib/server/security';

/**
 * 사장님 PC 의 충전 도우미(recharge-helper)가 부르는 주소의 공통 문 지키기.
 * RECHARGE_WORKER_SECRET 환경변수가 없으면 꺼져 있고, 헤더(x-worker-secret)의 비밀값이 맞아야만 통과한다.
 */
export function workerGuard(req: Request, bucket: string): NextResponse | null {
  const secret = process.env.RECHARGE_WORKER_SECRET;
  if (!secret) return NextResponse.json({ error: 'DISABLED' }, { status: 503 });
  const given = Buffer.from(req.headers.get('x-worker-secret') ?? '');
  const expected = Buffer.from(secret);
  if (!(given.length === expected.length && timingSafeEqual(given, expected))) return NextResponse.json({ error: 'UNAUTHORIZED' }, { status: 401 });
  if (!rateLimit(`${bucket}:${clientIp(req)}`, 120, 60 * 1000)) return NextResponse.json({ error: 'RATE_LIMITED' }, { status: 429 });
  return null;
}
