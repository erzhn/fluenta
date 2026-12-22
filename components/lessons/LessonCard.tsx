'use client'

import { motion } from 'framer-motion'
import { BookOpen, CheckCircle, Lock } from 'lucide-react'
import { textTone } from '@/lib/utils'
import type { Lesson } from '@/lib/lessons-data'
import { LEVEL_COLORS } from '@/lib/levels'

export function LessonCard({ lesson, unlocked, completed, current, onClick }: {
  lesson: Lesson
  unlocked: boolean
  completed: boolean
  current: boolean
  onClick: () => void
}) {
  const c = LEVEL_COLORS[lesson.level]
  return (
    <motion.button
      whileHover={unlocked ? { y: -2 } : {}}
      whileTap={unlocked ? { scale: 0.98 } : {}}
      onClick={onClick}
      disabled={!unlocked}
      className={`card-lift w-full text-left bg-card border rounded-2xl p-4 transition-all ${
        !unlocked ? 'opacity-40 grayscale cursor-not-allowed border-border'
          : completed ? 'border-[#10b981]/40 hover:border-[#10b981]/60'
          : current ? 'border-primary shadow-[0_0_20px_rgba(99,102,241,0.3)] hover:border-primary'
          : 'border-border hover:border-primary/40'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-foreground font-bold text-sm leading-snug truncate">{lesson.title}</p>
          <p className="text-muted-foreground text-xs mt-1">{lesson.duration}</p>
        </div>
        <div className="shrink-0 mt-0.5">
          {!unlocked ? <Lock className="w-4 h-4 text-muted-foreground" />
            : completed ? <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            : current ? <div className="w-4 h-4 rounded-full border-2 animate-pulse" style={{ borderColor: c }} />
            : <div className="w-4 h-4 rounded-full border-2 border-border" />}
        </div>
      </div>
      {current && (
        <div className="mt-2 text-xs font-semibold flex items-center gap-1" style={{ color: textTone(c) }}>
          <BookOpen className="w-3 h-3" />Текущий урок
        </div>
      )}
    </motion.button>
  )
}
