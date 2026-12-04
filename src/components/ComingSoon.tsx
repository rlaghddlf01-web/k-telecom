import { t } from '@/lib/i18n';
import { COMING_SOON_TEXT } from '@/lib/siteMode';
import { primeTranslations } from '@/lib/server/prime';

/** 요금제·휴대폰 화면을 숨기는 동안 대신 보여 주는 "준비 중입니다." */
export default async function ComingSoon() {
  await primeTranslations([COMING_SOON_TEXT]);
  return (
    <p className="rounded-2xl bg-soft px-6 py-16 text-center text-lg font-black text-slate-600" role="status">
      {t(COMING_SOON_TEXT)}
    </p>
  );
}
