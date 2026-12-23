import type { ReactNode } from 'react'
import Link from 'next/link'
import { ZhanDemo } from '@/components/landing/ZhanDemo'
import { Logo } from '@/components/Logo'

const LINKS = [
  { href: '#features', label: 'Возможности' },
  { href: '#how', label: 'Как это работает' },
  { href: '#scenarios', label: 'Сценарии' },
]

const STEPS = [
  { title: 'Войди по email', text: 'Без пароля и анкет: на почту придёт короткий код.' },
  { title: 'Начни диалог с Zhan', text: 'Выбери тему и общайся в своём темпе, Zhan исправит ошибки.' },
  { title: 'Занимайся каждый день', text: 'Проходи короткие уроки и повторяй слова, пока они свежие.' },
]

/** marked: слово под маркером внутри фразы. */
const SCENARIOS = [
  { title: 'Для работы', before: 'Could we move the ', marked: 'deadline', after: ' to Friday?' },
  { title: 'Для путешествий', before: "I'd like a ", marked: 'window seat', after: ', please.' },
  { title: 'Для общения', before: 'Did you watch anything ', marked: 'interesting', after: ' lately?' },
]

const WRAP = 'max-w-[1328px] mx-auto px-4 sm:px-6'
const H2 = 'text-[36px] sm:text-[56px] leading-[1.05] !tracking-[-0.045em]'
const SECTION = 'scroll-mt-6 py-20 sm:py-28'

function Start({ className = '' }: { className?: string }) {
  return <Link href="/auth/login" className={`btn-violet shrink-0 whitespace-nowrap ${className}`}>Начать бесплатно</Link>
}

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-background overflow-x-clip">
      <header className={`${WRAP} flex items-center justify-between gap-4 py-5`}>
        <Link href="/" className="flex items-center gap-2.5 text-2xl font-bold tracking-[-0.035em]"><Logo className="w-9" />Fluenta</Link>
        <nav aria-label="Разделы" className="hidden lg:flex items-center gap-8 text-muted-foreground">
          {LINKS.map((l) => <a key={l.href} href={l.href} className="inline-flex items-center hover:text-foreground transition-colors">{l.label}</a>)}
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link href="/auth/login" className="inline-flex items-center justify-center px-3 font-medium">Войти</Link>
          <Start className="hidden sm:inline-flex" />
        </div>
      </header>

      <main>
        <section className={`${WRAP} pt-12 sm:pt-16 pb-14 sm:pb-20`}>
          <h1 className="text-[clamp(42px,8.7vw,122px)] leading-[1.06] !tracking-[-0.055em]">
            Говори <span className="whitespace-nowrap">по-английски</span>{' '}
            <span className="block">
              <span aria-hidden className="relative inline-block text-struck/80 mr-[.22em]">
                идеально
                <svg viewBox="0 0 500 30" preserveAspectRatio="none" className="absolute -left-[3%] top-1/2 w-[106%] h-[.24em] overflow-visible">
                  <path className="pen-strike" pathLength={1} d="M4 17C90 6 180 24 270 12S430 8 496 17" fill="none" stroke="var(--pen)" strokeWidth="9" strokeLinecap="round" />
                </svg>
              </span>
              <span className="inline-block -rotate-[4deg]"><span className="hand pen-write inline-block text-[1.28em]">уверенно</span></span>
            </span>
          </h1>
          <div className="mt-10 sm:mt-12 flex flex-col-reverse sm:flex-row sm:items-center gap-7 sm:gap-10">
            <Start className="w-full sm:w-auto" />
            <p className="text-lg sm:text-[22px] sm:leading-snug max-w-[600px] text-balance">
              Zhan, твой AI-репетитор, разговаривает с тобой и правит ошибки прямо в твоей фразе. Полностью бесплатно.
            </p>
          </div>
        </section>

        <section aria-label="Пример исправления" className="border-t border-border">
          <div className={`${WRAP} py-10 sm:py-12`}><ZhanDemo /></div>
        </section>

        <section id="features" className={`bg-tint-blue ${SECTION}`}>
          <div className={WRAP}>
            <h2 className={`${H2} max-w-3xl mb-12 sm:mb-16`}>Каждая ошибка идёт в дело</h2>
            <div className="grid lg:grid-cols-[1.2fr_1fr] gap-5 lg:gap-6">
              <Feature className="lg:row-span-2" title="Разговор с Zhan" text="Любая тема, голосом или текстом. Ошибки Zhan объясняет по-русски, новые слова сохраняются в словарь прямо из переписки.">
                <div lang="en" className="space-y-5">
                  <p className="text-muted-foreground">How long have you worked there?</p>
                  <p className="text-2xl sm:text-[28px] leading-snug font-medium tracking-[-0.03em]">
                    I&apos;ve worked here <s className="text-struck decoration-pen decoration-[3px]">since two years</s> <span className="hand text-[1.2em] whitespace-nowrap">for two years</span>
                  </p>
                  <p lang="ru" className="hand text-[26px] -rotate-1">for про длительность, since про начало</p>
                  <p className="text-muted-foreground">Great! How big is your team?</p>
                  <p className="text-2xl sm:text-[28px] leading-snug font-medium tracking-[-0.03em]">Six people and a tight <span className="marked">deadline</span>.</p>
                </div>
              </Feature>
              <Feature title="Уроки от A1 до C1" text="Грамматика, чтение и аудирование короткими заданиями. Ответ проверяется сразу.">
                <p lang="en" className="text-2xl leading-snug font-medium tracking-[-0.03em]">
                  What <span className="hand text-[1.35em] pr-1">would</span> you do if you found a wallet?
                </p>
              </Feature>
              <Feature title="Слова, которые не забываются" text="Словарь сам напомнит о слове, когда пора его повторить.">
                <p lang="en" className="flex flex-wrap gap-x-4 gap-y-2 text-2xl font-medium tracking-[-0.03em]">
                  <span className="marked">deadline</span><span>reliable</span><span>budget</span><span className="marked">window seat</span>
                </p>
              </Feature>
            </div>
          </div>
        </section>

        <section id="how" className={`${WRAP} ${SECTION}`}>
          <h2 className={`${H2} mb-12`}>Как это работает</h2>
          <ol className="grid md:grid-cols-3 gap-x-10 gap-y-10">
            {STEPS.map((step, i) => (
              <li key={step.title} className="border-t-2 border-foreground pt-5">
                <span aria-hidden className="text-lg font-semibold">{i + 1}</span>
                <h3 className="text-[26px] leading-tight mt-8 mb-2.5">{step.title}</h3>
                <p className="text-lg text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="scenarios" className={`${WRAP} scroll-mt-6 pb-20 sm:pb-28`}>
          <h2 className={`${H2} mb-8`}>Сценарии</h2>
          <ul>
            {SCENARIOS.map((s) => (
              <li key={s.title} className="grid lg:grid-cols-[330px_1fr] gap-x-12 gap-y-2 items-baseline py-7 border-t border-border">
                <h3 className="text-lg !font-medium !tracking-normal text-muted-foreground">{s.title}</h3>
                <p lang="en" className="text-[26px] sm:text-[40px] leading-tight font-medium tracking-[-0.035em]">{s.before}<span className="marked">{s.marked}</span>{s.after}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-[#1C1633] text-white">
          <div className={`${WRAP} py-20 sm:py-28 flex flex-col lg:flex-row lg:items-end justify-between gap-10`}>
            <div>
              <h2 className="text-[42px] sm:text-[80px] leading-[1.02] !tracking-[-0.05em]">
                Fluenta полностью{' '}
                <span className="relative inline-block">бесплатна
                  <svg viewBox="0 0 500 30" preserveAspectRatio="none" aria-hidden className="absolute left-0 top-full w-full h-[.22em] overflow-visible">
                    <path d="M4 14C90 4 180 22 270 10S430 6 496 15" fill="none" stroke="#FF7A52" strokeWidth="9" strokeLinecap="round" />
                  </svg>
                </span>
              </h2>
              <p className="text-lg sm:text-xl text-[#CFC6F2] mt-10">Без подписок и платных тарифов.</p>
            </div>
            <Start className="!bg-marker !text-[#1C1633]" />
          </div>
        </section>
      </main>

      <footer className={`${WRAP} py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-muted-foreground`}>
        <p>Fluenta © 2026</p>
        <nav aria-label="Нижнее меню" className="flex flex-wrap justify-center gap-x-6">
          {[...LINKS, { href: '/auth/login', label: 'Войти' }].map((l) => (
            <Link key={l.href} href={l.href} className="inline-flex items-center hover:text-foreground transition-colors">{l.label}</Link>
          ))}
        </nav>
      </footer>
    </div>
  )
}

function Feature({ title, text, className = '', children }: {
  title: string
  text: string
  className?: string
  children: ReactNode
}) {
  return (
    <article className={`bg-background rounded-2xl p-6 sm:p-9 flex flex-col justify-between gap-10 ${className}`}>
      <div aria-hidden>{children}</div>
      <div>
        <h3 className="text-[26px] leading-tight">{title}</h3>
        <p className="text-lg text-muted-foreground mt-2 max-w-[520px]">{text}</p>
      </div>
    </article>
  )
}
