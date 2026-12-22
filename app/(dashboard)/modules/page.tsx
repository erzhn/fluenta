'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { BookOpen, ChevronRight, CheckCircle } from 'lucide-react'
import { PageHero } from '@/components/ui/PageHero'
import { MODULES } from '@/lib/modules-data'
import type { ModuleMeta } from '@/lib/modules-data'
import type { CompletedLessons } from '@/lib/lesson-progress'
import { useLessonProgress } from '@/hooks/useLessonProgress'
import { count, LESSONS_FORMS } from '@/lib/plural'

function getModuleProgress(module: ModuleMeta, completed: CompletedLessons) {
  const total = module.lessons.length
  const done = module.lessons.filter(l => completed[l.id]).length
  return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 }
}

export default function ModulesPage() {
  const { completed } = useLessonProgress()

  return (
    <div>
      <div className="max-w-4xl mx-auto pb-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <PageHero className="flex-1" title="Специальные модули"
              subtitle="Деловой английский, IELTS и TOEFL, разговорный клуб, грамматика" />
          </div>
        </motion.div>

        {/* Module cards */}
        <div className="grid gap-4">
          {MODULES.map((module, idx) => {
            const prog = getModuleProgress(module, completed)
            const isComplete = prog.done === prog.total

            return (
              <motion.div
                key={module.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 }}
              >
                <Link href={`/lessons?module=${module.id}`}>
                  <div className="bg-card rounded-3xl p-5 hover:bg-secondary/70 transition-all group cursor-pointer">
                    <div className="flex items-start gap-4">
                      {/* Icon */}
                      <div className="shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center bg-tint-blue">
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
                          <span className="text-sm text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                            {module.levels}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {count(module.lessons.length, LESSONS_FORMS)}
                          </span>
                          {isComplete && (
                            <span className="flex items-center gap-1 text-sm text-success">
                              <CheckCircle className="w-3.5 h-3.5" />
                              Завершён
                            </span>
                          )}
                        </div>

                        {/* Progress bar */}
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${prog.pct}%` }}
                              transition={{ duration: 0.8, ease: 'easeOut', delay: idx * 0.1 }}
                              className="h-full rounded-full bg-primary-solid"
                            />
                          </div>
                          <span className="text-sm text-muted-foreground shrink-0 w-16 text-right">
                            {prog.done} из {prog.total}
                          </span>
                        </div>

                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            )
          })}
        </div>

        {/* Main course link */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-6"
        >
          <Link href="/lessons">
            <div className="bg-card rounded-2xl p-4 hover:bg-secondary/70 transition-all flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-tint-blue flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-foreground font-medium text-sm group-hover:text-primary transition-colors">
                  Основной курс
                </p>
                <p className="text-muted-foreground text-sm mt-0.5">A1–C1 · Базовые навыки английского</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}