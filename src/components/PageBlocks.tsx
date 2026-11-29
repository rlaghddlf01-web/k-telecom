import { Fragment } from 'react';
import Link from '@/components/LocaleLink';
import OpenChatButton from '@/components/OpenChatButton';
import {
  ArrowDown, ArrowRight, Truck, Languages, ScanLine, Wrench, Wifi, Tv, Globe2, CardSim, Smartphone, ShieldCheck,
  Headset, Wallet, BadgeCheck, Handshake, Clock, Info, ChevronDown, ExternalLink,
  type LucideIcon,
} from 'lucide-react';
import type { Block, IconName } from '@/lib/pages';
import { getLang, t } from '@/lib/i18n';
import { FREET_SELF_URL, freetStartUrl, parsePlanPick } from '@/lib/freet';
import { forKorean, hiddenForKorean } from '@/lib/content/koFilter';

/** 프리티 셀프개통 버튼은 중계 주소가 켜져 있으면 고객 언어 번역 화면으로 연다 */
const ctaHref = (href: string) => (href.startsWith(FREET_SELF_URL) ? freetStartUrl(getLang(), parsePlanPick(href)) : href);

const ICONS: Record<IconName, LucideIcon> = {
  truck: Truck, languages: Languages, scan: ScanLine, wrench: Wrench, wifi: Wifi, tv: Tv,
  globe: Globe2, sim: CardSim, phone: Smartphone, shield: ShieldCheck, headset: Headset,
  wallet: Wallet, badge: BadgeCheck, handshake: Handshake, clock: Clock,
};

function Heading({ children }: { children?: string }) {
  if (!children) return null;
  return <h2 className="mb-4 text-lg font-black tracking-tight">{t(children)}</h2>;
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'notice':
      return (
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{t(block.text)}</p>
        </div>
      );

    case 'text':
      return (
        <div>
          <Heading>{block.heading}</Heading>
          <div className="space-y-2 text-sm leading-relaxed text-slate-600">
            {block.paragraphs.map((p) => (
              <p key={p}>{t(p)}</p>
            ))}
          </div>
        </div>
      );

    case 'cards':
      return (
        <ul className="grid gap-4 sm:grid-cols-2">
          {block.items.map(({ icon, title, desc }) => {
            const Icon = ICONS[icon];
            return (
              <li key={title} className="rounded-2xl bg-soft p-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand shadow-sm">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-sm font-extrabold">{t(title)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{t(desc)}</p>
              </li>
            );
          })}
        </ul>
      );

    case 'steps':
      // flow: 단계 사이에 화살표를 넣어 "다음으로 이어지는 순서"가 한눈에 보이게 한다 (좁은 화면은 아래 화살표, 넓은 화면은 오른쪽 화살표)
      if (block.flow) {
        return (
          <div>
            <Heading>{block.heading}</Heading>
            <ol className="flex flex-col items-stretch gap-1 lg:flex-row lg:gap-0">
              {block.items.map((s, i) => (
                <Fragment key={s.title}>
                  {i > 0 && (
                    <li aria-hidden="true" className="flex items-center justify-center py-1 text-brand lg:px-2 lg:py-0">
                      <ArrowDown className="h-7 w-7 lg:hidden" strokeWidth={3} />
                      <ArrowRight className="hidden h-7 w-7 lg:block rtl:-scale-x-100" strokeWidth={3} />
                    </li>
                  )}
                  <li className="flex-1 rounded-2xl border-2 border-brand/15 bg-white p-5 shadow-sm">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-black text-white">{i + 1}</span>
                    <h3 className="mt-3 text-base font-extrabold">{t(s.title)}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t(s.desc)}</p>
                    {s.prep && <p className="mt-3 rounded-lg bg-soft px-3 py-2 text-xs font-semibold leading-relaxed text-slate-700">{t(s.prep)}</p>}
                    {s.links?.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {s.links.map((l) => (
                          <Link key={l.label} href={ctaHref(l.href)} className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-dark">{t(l.label)}</Link>
                        ))}
                      </div>
                    ) : null}
                  </li>
                </Fragment>
              ))}
            </ol>
          </div>
        );
      }
      return (
        <div>
          <Heading>{block.heading}</Heading>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {block.items.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-black/5 p-5 shadow-sm">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-black text-white">
                  {i + 1}
                </span>
                <h3 className="mt-3 text-sm font-extrabold">{t(s.title)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{t(s.desc)}</p>
                {s.prep && <p className="mt-3 rounded-lg bg-soft px-3 py-2 text-xs font-semibold leading-relaxed text-slate-700">{t(s.prep)}</p>}
                    {s.links?.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {s.links.map((l) => (
                          <Link key={l.label} href={ctaHref(l.href)} className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-dark">{t(l.label)}</Link>
                        ))}
                      </div>
                    ) : null}
              </li>
            ))}
          </ol>
        </div>
      );

    case 'table':
      return (
        <div>
          <Heading>{block.heading}</Heading>
          <div className="overflow-x-auto rounded-2xl ring-1 ring-black/10">
            <table className="w-full text-left text-sm">
              {block.head && (
                <thead className="bg-soft text-xs font-bold text-slate-500">
                  <tr>
                    {block.head.map((h) => (
                      <th key={h} className="px-4 py-3">{t(h)}</th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-black/5">
                {block.rows.filter((row) => !hiddenForKorean(...row)).map((row) => (
                  <tr key={row[0]}>
                    {row.map((cell, i) => (
                      <td
                        key={cell + i}
                        className={`px-4 py-3.5 ${!block.head && i === 0 ? 'w-32 bg-soft font-bold' : 'text-slate-600'}`}
                      >
                        {/* "@@" 로 시작하는 칸은 번역하지 않고 그대로 보여 준다 (다른 나라 말 화면에서도 한국어 버튼 이름을 알아볼 수 있게) */}
                        {cell.startsWith('@@') ? <span className="font-bold text-ink">{cell.slice(2)}</span> : t(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

    case 'faq':
      return (
        <ul className="divide-y divide-black/5 rounded-2xl ring-1 ring-black/10">
          {block.items.filter((f) => !hiddenForKorean(f.q, f.a)).map((f) => (
            <li key={f.q}>
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-bold">
                  <span>
                    <span className="mr-2 text-brand">Q</span>
                    {t(f.q)}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="bg-soft px-5 py-4 text-sm leading-relaxed text-slate-600">{t(f.a)}</p>
              </details>
            </li>
          ))}
        </ul>
      );

    case 'links':
      return (
        <div>
          <Heading>{block.heading}</Heading>
          <ul className="space-y-2">
            {block.items.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline"
                >
                  {t(l.label)} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      );

    case 'cta':
      if (block.highlight) {
        return (
          <div
            className="flex flex-col items-start justify-between gap-5 rounded-3xl p-8 text-white shadow-xl ring-4 ring-amber-300/60 sm:flex-row sm:items-center sm:p-10"
            style={{ background: 'linear-gradient(135deg, #ff3d00 0%, #ff0066 55%, #b5179e 100%)' }}
          >
            <div>
              <p className="text-2xl font-black sm:text-3xl">{t(block.title)}</p>
              <p className="mt-2 text-sm font-medium text-white/90 sm:text-base">{t(block.desc)}</p>
            </div>
            <Link
              href={ctaHref(block.href)}
              className="shrink-0 animate-pulse rounded-full bg-white px-9 py-4 text-base font-black text-[#ff0066] shadow-lg transition-transform hover:scale-105"
            >
              {t(block.label)} →
            </Link>
          </div>
        );
      }
      return (
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-navy p-7 text-white sm:flex-row sm:items-center">
          <div>
            <p className="text-lg font-black">{t(block.title)}</p>
            <p className="mt-1 text-sm text-white/65">{t(block.desc)}</p>
          </div>
          {block.chat ? (
            <OpenChatButton className="shrink-0 rounded-full bg-brand px-7 py-3 text-sm font-bold transition-colors hover:bg-brand-dark">
              {t(block.label)}
            </OpenChatButton>
          ) : (
          <Link
            href={ctaHref(block.href)}
            className="shrink-0 rounded-full bg-brand px-7 py-3 text-sm font-bold transition-colors hover:bg-brand-dark"
          >
            {t(block.label)}
          </Link>
          )}
        </div>
      );
  }
}

export default function PageBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="space-y-10">
      {forKorean(blocks).map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  );
}
