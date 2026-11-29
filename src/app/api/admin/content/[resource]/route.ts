import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { isAdminRequest } from '@/lib/server/adminAuth';
import {
  StoreUnavailableError,
  deleteRow,
  deleteRows,
  insertRows,
  listRows,
  storeMode,
  updateRow,
  type Resource,
} from '@/lib/server/cmsStore';
import { sanitizeBanner, sanitizeFaq, sanitizePlan, sanitizePost, sanitizeProduct } from '@/lib/content/validate';
import { DEFAULT_BANNERS } from '@/lib/content/defaults';
import { PHONES } from '@/lib/phones';
import { PHONE_EXTRAS } from '@/lib/phoneExtras';
import { PLANS } from '@/lib/plans';
import { EVENTS, NOTICES, type Post } from '@/lib/boards';
import { FAQS } from '@/lib/faq';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Ctx {
  params: Promise<{ resource: string }>;
}

const json = (body: unknown, status = 200) => NextResponse.json(body, { status });
const unauthorized = () => json({ error: 'Unauthorized' }, 401);
const RESOURCES: Resource[] = ['banners', 'products', 'plans', 'events', 'notices', 'faqs'];
const isResource = (v: string): v is Resource => (RESOURCES as string[]).includes(v);

const postRow = (p: Post) => ({
  title: p.title,
  period: p.period ?? '',
  body: p.body.join('\n'),
  published_at: p.date,
  sort_order: 0,
  active: true,
});

/** 기본 내용 가져오기: 지금 사이트에 보이는 기본 내용을 DB 행으로 바꾼다 */
function seedRows(resource: Resource): Record<string, unknown>[] {
  switch (resource) {
    case 'banners':
      return DEFAULT_BANNERS.map(({ id: _id, ...rest }) => rest);
    case 'products':
      return PHONES.map((p, i) => ({
        grp: p.group,
        tag: p.tag,
        title: p.title,
        price: p.price,
        note: p.note,
        badge: p.badge ?? '',
        description: p.description ?? '',
        specs: p.specs ?? PHONE_EXTRAS[p.title]?.rows ?? [],
        official_url: p.official ?? PHONE_EXTRAS[p.title]?.official ?? '',
        is_new: p.isNew ?? PHONE_EXTRAS[p.title]?.isNew ?? false,
        image_url: p.image ?? '',
        kind: p.kind,
        color_from: p.from,
        color_to: p.to,
        sort_order: i + 1,
        active: true,
      }));
    case 'plans':
      return PLANS.map((p, i) => ({
        name: p.name,
        network: p.network,
        data_label: p.dataLabel,
        // DB 열이 정수(integer)라서 0.3·10.3 같은 소수는 반올림해 넣는다
        data_gb: Math.round(p.dataGB),
        voice: p.voice,
        sms: p.sms,
        price: p.price,
        promo_price: p.promoPrice,
        promo_note: p.promoNote,
        features: p.features,
        badge: p.badge ?? '',
        sort_order: i + 1,
        active: true,
      }));
    case 'events':
      return EVENTS.map(postRow);
    case 'notices':
      return NOTICES.map(postRow);
    case 'faqs':
      return FAQS.map((f, i) => ({ category: f.category, q: f.q, a: f.a, sort_order: i + 1, active: true }));
  }
}

/** 저장이 성공하면 사이트 화면이 바로 새 내용을 쓰도록 캐시를 비운다 */
const refreshSite = () => revalidatePath('/', 'layout');

function handleError(err: unknown) {
  if (err instanceof StoreUnavailableError) {
    return json({ error: '저장소가 연결되지 않았습니다. Supabase 설정을 먼저 해 주세요.' }, 503);
  }
  // Supabase 오류는 Error 가 아닌 일반 객체라서 message 를 직접 꺼낸다 (관리자 화면에서 원인을 볼 수 있게 함)
  const detail = String((err as { message?: string })?.message ?? '').slice(0, 200);
  console.error('admin content error:', detail || (err instanceof Error ? err.name : 'unknown'));
  return json({ error: detail ? `처리 중 오류가 발생했습니다. (${detail})` : '처리 중 오류가 발생했습니다.' }, 500);
}

const sanitize = (resource: Resource, input: unknown) => {
  const allowData = storeMode() === 'memory';
  switch (resource) {
    case 'banners':
      return sanitizeBanner(input, allowData);
    case 'products':
      return sanitizeProduct(input, allowData);
    case 'plans':
      return sanitizePlan(input);
    case 'faqs':
      return sanitizeFaq(input);
    default:
      return sanitizePost(input);
  }
};

/** GET: 전체 목록 (노출 여부와 관계없이) */
export async function GET(req: NextRequest, ctx: Ctx) {
  if (!isAdminRequest(req)) return unauthorized();
  const { resource } = await ctx.params;
  if (!isResource(resource)) return json({ error: 'Not found' }, 404);
  try {
    return json({ mode: storeMode(), rows: await listRows(resource, { fresh: true }) });
  } catch (err) {
    return handleError(err);
  }
}

/** POST: { action: 'seed' } 기본 내용 가져오기 / 그 외에는 새 항목 등록 */
export async function POST(req: NextRequest, ctx: Ctx) {
  if (!isAdminRequest(req)) return unauthorized();
  const { resource } = await ctx.params;
  if (!isResource(resource)) return json({ error: 'Not found' }, 404);

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return json({ error: 'Bad request' }, 400);

  try {
    if (body.action === 'seed') {
      if ((await listRows(resource, { fresh: true })).length > 0) {
        return json({ error: '이미 등록된 내용이 있어 기본 내용을 가져올 수 없습니다.' }, 409);
      }
      const count = await insertRows(resource, seedRows(resource));
      refreshSite();
      return json({ success: true, count });
    }

    // 지금 등록된 항목을 모두 지우고 기본 내용(요금제·상품은 프리티 홈페이지 기준)으로 바꾼다.
    // 새 항목을 먼저 넣고 나서 이전 것을 지우므로, 중간에 실패해도 목록이 비지 않는다.
    if (body.action === 'replace') {
      const old = await listRows(resource, { fresh: true });
      const count = await insertRows(resource, seedRows(resource));
      const removed = await deleteRows(resource, old.map((row) => String(row.id)));
      refreshSite();
      return json({ success: true, count, removed });
    }

    const checked = sanitize(resource, body.item ?? body);
    if (!checked.ok) return json({ error: checked.error }, 400);
    await insertRows(resource, [checked.value]);
    refreshSite();
    return json({ success: true });
  } catch (err) {
    return handleError(err);
  }
}

/**
 * PATCH: { id, item } 전체 수정 / { id, active } 노출 켜기·끄기 / { id, sort_order } 순서 변경
 */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  if (!isAdminRequest(req)) return unauthorized();
  const { resource } = await ctx.params;
  if (!isResource(resource)) return json({ error: 'Not found' }, 404);

  const body = await req.json().catch(() => null);
  if (!body || typeof body.id !== 'string' || !UUID_RE.test(body.id)) return json({ error: 'Bad request' }, 400);

  let patch: Record<string, unknown>;
  if (body.item !== undefined) {
    const checked = sanitize(resource, body.item);
    if (!checked.ok) return json({ error: checked.error }, 400);
    patch = checked.value;
  } else if (typeof body.active === 'boolean') {
    patch = { active: body.active };
  } else if (Number.isFinite(body.sort_order)) {
    patch = { sort_order: Math.max(-9999, Math.min(9999, Math.trunc(body.sort_order))) };
  } else {
    return json({ error: 'Nothing to update' }, 400);
  }

  try {
    if (!(await updateRow(resource, body.id, patch))) return json({ error: 'Not found' }, 404);
    refreshSite();
    return json({ success: true });
  } catch (err) {
    return handleError(err);
  }
}

/** DELETE ?id=... */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  if (!isAdminRequest(req)) return unauthorized();
  const { resource } = await ctx.params;
  if (!isResource(resource)) return json({ error: 'Not found' }, 404);

  const id = req.nextUrl.searchParams.get('id') ?? '';
  if (!UUID_RE.test(id)) return json({ error: 'Bad request' }, 400);

  try {
    if (!(await deleteRow(resource, id))) return json({ error: 'Not found' }, 404);
    refreshSite();
    return json({ success: true });
  } catch (err) {
    return handleError(err);
  }
}
