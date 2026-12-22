'use client'

import { motion, useAnimation, useMotionValue, useTransform } from 'framer-motion'
import { Check, X } from 'lucide-react'
import type { VocabWord } from '@/lib/vocabulary-data'

const SWIPE_DISTANCE = 100

/** Карточка для сортировки слов: вправо — знаю, влево — буду учить. То же делают кнопки. */
export function SwipeCard({ word, onKnow, onLearn }: { word: VocabWord; onKnow: () => void; onLearn: () => void }) {
  const controls = useAnimation()
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-15, 15])

  async function leave(direction: 1 | -1) {
    await controls.start({ x: direction * 300, opacity: 0, transition: { duration: 0.2 } })
    if (direction === 1) onKnow()
    else onLearn()
  }

  return (
    <div className="overflow-hidden">
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.x) > SWIPE_DISTANCE) void leave(info.offset.x > 0 ? 1 : -1)
          else void controls.start({ x: 0 })
        }}
        animate={controls}
        style={{ x, rotate }}
        className="max-w-sm mx-auto bg-card border border-border rounded-2xl p-8 cursor-grab active:cursor-grabbing select-none text-center touch-pan-y"
      >
        <p className="text-3xl font-bold text-foreground mb-3">{word.word}</p>
        <p className="text-primary text-lg">{word.translation}</p>
        <p className="text-muted-foreground text-sm mt-4 italic">«{word.example}»</p>
      </motion.div>
      <div className="flex gap-3 max-w-sm mx-auto mt-4">
        <button onClick={() => void leave(-1)}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-primary/10 border border-primary/30 text-primary font-semibold">
          <X className="w-4 h-4" />Буду учить
        </button>
        <button onClick={() => void leave(1)}
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-semibold">
          <Check className="w-4 h-4" />Знаю
        </button>
      </div>
    </div>
  )
}
