import { relayFreet } from '@/lib/server/freetRelay';

// 프리티 가입 화면 중계 (중계 주소로 들어온 요청만 next.config.ts 의 rewrite 로 여기에 닿는다. 본체 주소에서는 404)
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
// 프리티 서버가 한국에 있어서, 중계만 서울에서 돌려 왕복 시간을 줄인다 (사이트 나머지는 그대로)
export const preferredRegion = 'icn1';

type Ctx = { params: Promise<{ path?: string[] }> };
const handle = async (req: Request, ctx: Ctx) => relayFreet(req, (await ctx.params).path ?? []);

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const HEAD = handle;
export const OPTIONS = handle;
