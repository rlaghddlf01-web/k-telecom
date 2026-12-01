import Link from '@/components/LocaleLink';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CATEGORIES } from '@/lib/site';
import { ht } from '@/lib/content/homeText';
import { hiddenForKorean } from '@/lib/content/koFilter';

// 카테고리마다 다른 색의 둥근 아이콘 (순서는 CATEGORIES 와 같다)
const TONES = [
  'from-[#60a5fa] to-[#2563eb]',
  'from-[#fb7185] to-[#e11d48]',
  'from-[#34d399] to-[#059669]',
  'from-[#38bdf8] to-[#0284c7]',
  'from-[#fbbf24] to-[#f97316]',
  'from-[#a78bfa] to-[#7c3aed]',
  'from-[#f472b6] to-[#db2777]',
];

export default function PopularCategories() {
  // 한국어 화면(한국인 고객)에서는 국제통화 같은 외국인용 항목을 뺀다
  const categories = CATEGORIES.filter((c) => !hiddenForKorean(c.label));
  return (
    <section className="mx-auto max-w-5xl px-4 py-16 text-center">
      <h2 className="section-title">{ht('인기 카테고리')}</h2>
      <div className="relative mt-9 rounded-[2.5rem] bg-gradient-to-r from-pill to-[#7a5cff] px-4 pb-6 pt-7 shadow-[0_18px_40px_-18px_rgba(91,79,224,0.7)] md:px-6 md:pb-5 md:pt-9">
        <span aria-hidden="true" className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white md:flex">
          <ChevronLeft className="h-4 w-4" />
        </span>
        <span aria-hidden="true" className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white md:flex">
          <ChevronRight className="h-4 w-4" />
        </span>
        {/* 항목 수가 달라져도(한국어 화면은 5개) 아이콘이 가운데에 모이도록 flex 로 가운데 정렬한다 */}
        <ul className="flex flex-wrap justify-center gap-x-2 gap-y-5 md:px-6">
          {categories.map(({ label, icon: Icon, href }, i) => (
            <li key={label} className={`basis-[calc(25%-0.5rem)] ${categories.length === 6 ? 'md:basis-[calc(100%/6-0.5rem)]' : 'md:basis-[calc(100%/7-0.5rem)]'}`}>
              <Link href={href} className="group flex flex-col items-center gap-3">
                <span className={`flex h-14 w-14 items-center justify-center md:-mt-14 md:h-[68px] md:w-[68px] rounded-full bg-gradient-to-br ${TONES[i % TONES.length]} text-white ring-4 ring-white shadow-[0_10px_24px_-8px_rgba(0,0,0,0.45)] transition-transform group-hover:-translate-y-1.5`}>
                  <Icon className="h-7 w-7" strokeWidth={1.7} />
                </span>
                <span className="text-[11px] font-semibold leading-tight text-white md:text-xs">{ht(label)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
