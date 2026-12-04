import { NextResponse } from 'next/server';
import { clientIp, rateLimit } from '@/lib/server/security';
import { saveSubmission } from '@/lib/server/submissions';
import { sendKakaoMemo } from '@/lib/server/kakaoNotify';
import { DATA_PRODUCTS, RECHARGE_KINDS, RECHARGE_PREFIX, VOICE_AMOUNTS, planItemValue, type RechargeKind } from '@/lib/recharge';
import { getPlans } from '@/lib/content/load';
import { isLang } from '@/lib/langs';
import { PLANS_ENABLED } from '@/lib/siteMode';

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** 선불 충전 요청 접수: 번호·종류·상품만 저장한다. 결제 정보는 받지 않는다. */
export async function POST(req: Request) {
  // 요금제·충전을 숨기는 동안(siteMode.ts)은 접수하지 않는다
  if (!PLANS_ENABLED) return NextResponse.json({ error: '준비 중입니다.' }, { status: 503 });
  if (!rateLimit(`recharge:${clientIp(req)}`, 5, 10 * 60 * 1000)) {
    return NextResponse.json({ error: '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.' }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 });

  const phone = str(body.phone, 20).replace(/\D/g, '');
  if (!/^010\d{8}$/.test(phone)) {
    return NextResponse.json({ error: '휴대폰 번호 11자리를 010으로 시작하게 입력해 주세요.' }, { status: 400 });
  }
  const kind = body.kind as RechargeKind;
  if (!(kind in RECHARGE_KINDS)) return NextResponse.json({ error: '충전 종류를 선택해 주세요.' }, { status: 400 });

  let item = '';
  if (kind === 'data') {
    item = str(body.item, 60);
    // 목록의 상품이거나, 사이트에 등록된 선불 요금제에서 넘어온 값이어야 한다
    const known =
      (DATA_PRODUCTS as readonly string[]).includes(item) ||
      (await getPlans()).plans.some((p) => p.billing === 'prepaid' && planItemValue({ network: p.network, name: p.name, price: p.promoPrice }) === item);
    if (!known) return NextResponse.json({ error: '상품을 선택해 주세요.' }, { status: 400 });
  } else {
    const amount = Number(body.item);
    if (!(VOICE_AMOUNTS as readonly number[]).includes(amount)) return NextResponse.json({ error: '충전 금액을 선택해 주세요.' }, { status: 400 });
    item = `${amount.toLocaleString('ko-KR')}원`;
  }
  if (body.agree !== true) return NextResponse.json({ error: '개인정보 수집·이용에 동의해 주세요.' }, { status: 400 });

  // 같은 번호가 짧은 시간에 반복 접수되는 것을 막는다
  if (!rateLimit(`recharge-phone:${phone}`, 3, 60 * 60 * 1000)) {
    return NextResponse.json({ error: '같은 번호로 요청이 이미 접수되었습니다. 담당자가 확인하고 있습니다.' }, { status: 429 });
  }

  const label = RECHARGE_KINDS[kind];
  // 고객이 쓰는 언어를 접수 글 끝에 남겨 둔다 (처리 결과 문자를 그 나라 말로 보내기 위해)
  const lang = isLang(body.lang) ? body.lang : '';
  const saved = await saveSubmission('inquiry', {
    name: '충전요청',
    phone,
    email: null,
    category: '기타',
    message: `${RECHARGE_PREFIX}${label}] ${item}${lang ? ` [언어:${lang}]` : ''}`,
  });
  if (saved.failed) return NextResponse.json({ error: '접수 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.' }, { status: 500 });

  // 사장님 카카오톡 알림 (설정이 없으면 보내지 않음). 번호는 알림에 넣지 않고 관리자 화면에서 본다.
  await sendKakaoMemo(`💳 선불 충전 요청 (${label})\n${item}\n관리자 화면에서 번호를 확인하세요.`);
  return NextResponse.json({ ok: true });
}
