import type { ReactNode } from 'react'
import Link from 'next/link'
import { BarChart3, BookOpen, Bookmark, Briefcase, Check, MessageSquare, Plane, type LucideIcon } from 'lucide-react'
import { ZhanDemo } from '@/components/landing/ZhanDemo'
import { Progress } from '@/components/ui/Progress'
import { Zhan } from '@/components/Zhan'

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

const SCENARIOS: { icon: LucideIcon; title: string; example: string }[] = [
  { icon: Briefcase, title: 'Для работы', example: 'Could we move the deadline to Friday and review the budget together?' },
  { icon: Plane, title: 'Для путешествий', example: "I'd like to check in for my flight and ask for a window seat, please." },
  { icon: MessageSquare, title: 'Для общения', example: 'How was your weekend? Did you watch anything interesting lately?' },
]

const H2 = 'text-[32px] sm:text-[40px] leading-tight'
const SECTION = 'scroll-mt-6 mt-20 sm:mt-28'

function Start({ className = '' }: { className?: string }) {
  return <Link href="/auth/login" className={`btn-violet whitespace-nowrap ${className}`}>Начать бесплатно</Link>
}

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <header className="flex items-center justify-between gap-4 py-4">
          <Link href="/" className="flex items-center gap-2.5 text-xl font-semibold"><Zhan className="w-9" />Fluenta</Link>
          <nav aria-label="Разделы" className="hidden lg:flex items-center gap-8 text-muted-foreground">
            {LINKS.map((l) => <a key={l.href} href={l.href} className="inline-flex items-center hover:text-foreground transition-colors">{l.label}</a>)}
          </nav>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link href="/auth/login" className="inline-flex items-center justify-center px-3 font-medium">Войти</Link>
            <Start className="hidden sm:inline-flex" />
          </div>
        </header>

        <main>
          <section className="bg-tint-blue rounded-[32px] sm:rounded-[40px] p-6 sm:p-10 lg:p-12 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            <div>
              <h1 className="text-[42px] sm:text-6xl xl:text-7xl leading-[1.05] tracking-tight">Говори <span className="min-[380px]:whitespace-nowrap">по-английски</span> уверенно</h1>
              <p className="text-lg sm:text-xl text-on-blue mt-5 mb-8 max-w-md">
                Zhan, твой AI-репетитор, разговаривает с тобой и сразу исправляет ошибки. Полностью бесплатно.
              </p>
              <Start className="w-full sm:w-auto" />
            </div>
            <ZhanDemo />
          </section>

          <section id="features" className={SECTION}>
            <h2 className={`${H2} mb-8`}>Возможности</h2>
            <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
              <Feature icon={MessageSquare} title="AI-репетитор Zhan" look="bg-tint-blue text-on-blue md:col-span-2 md:grid md:grid-cols-2 md:gap-10 md:items-center"
                text="Поддержит разговор на любую тему голосом или текстом, объяснит ошибки по-русски и поможет запомнить новые слова прямо из переписки.">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="bg-card rounded-3xl rounded-bl-md px-5 py-3.5">Great! How big is your team?</p>
                  <div className="flex-1 flex items-center justify-between gap-6 bg-tint-yellow rounded-3xl px-5 py-3">
                    <p><strong className="block font-semibold">deadline</strong><span className="text-sm text-on-yellow">срок сдачи</span></p>
                    <Bookmark className="w-5 h-5" />
                  </div>
                </div>
              </Feature>
              <Feature icon={BookOpen} title="Уроки от A1 до C1" look="bg-tint-green text-on-green"
                text="Короткие упражнения по грамматике, чтению и аудированию. Ответ проверяется сразу.">
                <p className="font-semibold mb-4">What ___ you do if you found a wallet?</p>
                <div className="grid grid-cols-2 gap-3 font-medium">
                  <p className="bg-card text-muted-foreground rounded-2xl px-4 py-3">will</p>
                  <p className="bg-tint-green rounded-2xl px-4 py-3 flex items-center justify-between">would<Check className="w-5 h-5 text-success" /></p>
                </div>
              </Feature>
              <Feature icon={BarChart3} title="Твой прогресс" look="bg-tint-yellow text-on-yellow"
                text="Опыт, серия дней и повторение слов через правильные промежутки, чтобы ничего не забывалось.">
                <p className="text-3xl font-bold">740 XP</p>
                <p className="text-muted-foreground mt-1 mb-4">4 дня подряд</p>
                <Progress value={0.74} label="Пример прогресса" track="bg-card" />
              </Feature>
            </div>
          </section>

          <section id="how" className={SECTION}>
            <h2 className={`${H2} mb-8`}>Как это работает</h2>
            <ol className="grid md:grid-cols-3 gap-8">
              {STEPS.map((step, i) => (
                <li key={step.title}>
                  <span aria-hidden className="text-[44px] leading-none font-bold text-primary">{i + 1}</span>
                  <h3 className="text-xl mt-3 mb-1.5">{step.title}</h3>
                  <p className="text-muted-foreground">{step.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="scenarios" className={SECTION}>
            <h2 className={`${H2} mb-4`}>Сценарии</h2>
            <ul>
              {SCENARIOS.map(({ icon: Icon, title, example }) => (
                <li key={title} className="grid md:grid-cols-3 gap-x-8 gap-y-2 py-6 border-t border-border first:border-t-0">
                  <h3 className="flex items-center gap-3 text-xl"><Icon className="w-6 h-6 text-primary" />{title}</h3>
                  <p lang="en" className="md:col-span-2 text-lg text-muted-foreground">{example}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-20 sm:mt-28 bg-tint-yellow rounded-[32px] sm:rounded-[40px] p-6 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className={H2}>Fluenta полностью бесплатна</h2>
              <p className="text-lg text-on-yellow mt-2">Без подписок и платных тарифов.</p>
            </div>
            <Start />
          </section>
        </main>

        <footer className="mt-16 border-t border-border py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-muted-foreground">
          <p>Fluenta © 2026</p>
          <nav aria-label="Нижнее меню" className="flex flex-wrap justify-center gap-x-6">
            {[...LINKS, { href: '/auth/login', label: 'Войти' }].map((l) => (
              <Link key={l.href} href={l.href} className="inline-flex items-center hover:text-foreground transition-colors">{l.label}</Link>
            ))}
          </nav>
        </footer>
      </div>
    </div>
  )
}

function Feature({ icon: Icon, title, text, look, children }: {
  icon: LucideIcon
  title: string
  text: string
  look: string
  children: ReactNode
}) {
  return (
    <article className={`rounded-[32px] p-6 sm:p-8 ${look}`}>
      <div>
        <h3 className="flex items-center gap-3 text-2xl text-foreground"><Icon className="w-6 h-6" />{title}</h3>
        <p className="text-lg mt-3">{text}</p>
      </div>
      <div aria-hidden className="mt-6 md:last:mt-6 bg-background text-foreground rounded-3xl p-5">{children}</div>
    </article>
  )
}
