'use client'

import Link from 'next/link'
import { BookOpen, ChevronRight, CheckCircle } from 'lucide-react'
import { LoadError } from '@/components/ui/LoadError'
import { PageHero } from '@/components/ui/PageHero'
import { Progress } from '@/components/ui/Progress'
import { MODULES } from '@/lib/modules'
import { useLessonProgress } from '@/hooks/useLessonProgress'
import { count, LESSONS_FORMS } from '@/lib/plural'

export function Modules({ lessonIds }: { lessonIds: Record<string, string[]> }) {
  const { completed, failed, retry } = useLessonProgress()

  if (failed) return <LoadError title="Не удалось загрузить твой прогресс" onRetry={retry} />

  return (
    <div>
      <div className="max-w-4xl mx-auto pb-8">
        {/* Header */}
        <PageHero className="mb-8" title="Специальные модули"
          subtitle="Деловой английский, IELTS и TOEFL, разговорный клуб, грамматика" />

        {/* Module cards */}
        <div className="grid gap-4">
          {MODULES.map((module) => {
            const total = lessonIds[module.id].length
            const done = lessonIds[module.id].filter((id) => completed[id]).length

            return (
              <div key={module.id}>
                <Link href={`/lessons?module=${module.id}`}>
                  <div className="border-t border-border py-6 group cursor-pointer">
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className="shrink-0 w-10 h-7 flex items-center">
                        <module.icon className="w-6 h-6 text-primary" strokeWidth={1.75} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div>
                            <h2 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                              {module.title}
                            </h2>
                            <p className="text-muted-foreground text-sm mt-0.5">{module.description}</p>
                          </div>
                          <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-1" />
                        </div>

                        {/* Meta */}
                        <div className="flex items-center gap-3 mt-2 mb-3">
                          <span className="text-sm text-muted-foreground font-semibold">
                            {module.levels}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {count(total, LESSONS_FORMS)}
                          </span>
                          {done === total && (
                            <span className="flex items-center gap-1 text-sm text-success">
                              <CheckCircle className="w-3.5 h-3.5" />
                              Завершён
                            </span>
                          )}
                        </div>

                        {/* Progress bar */}
                        <div className="flex items-center gap-3">
                          <Progress value={done / total} label={module.title} track="bg-secondary" className="flex-1" />
                          <span className="text-sm text-muted-foreground shrink-0 w-16 text-right">
                            {done} из {total}
                          </span>
                        </div>

                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            )
          })}
        </div>

        {/* Main course link */}
        <div className="mt-6">
          <Link href="/lessons">
            <div className="border-t border-border py-5 flex items-center gap-3 group">
              <div className="w-10 flex items-center shrink-0 mr-1">
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-lg text-foreground font-semibold group-hover:text-primary transition-colors">
                  Основной курс
                </p>
                <p className="text-muted-foreground text-sm mt-0.5">A1–C1 · Базовые навыки английского</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}