'use client'

import { motion, useAnimation, useMotionValue, useTransform } from 'framer-motion'
import { BookmarkPlus, Check } from 'lucide-react'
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
        className="bg-tint-blue rounded-3xl px-6 py-14 cursor-grab active:cursor-grabbing select-none text-center touch-pan-y"
      >
        <p className="text-4xl font-bold mb-3 break-words"><span className="marked">{word.word}</span></p>
        <p className="text-xl font-semibold">{word.translation}</p>
        <p className="text-on-blue mt-3">{word.example}</p>
      </motion.div>
      <div className="flex gap-3 mt-4">
        <button onClick={() => void leave(-1)}
          className="flex-1 min-h-14 flex items-center justify-center gap-2 rounded-2xl bg-card hover:bg-secondary font-medium transition-colors">
          <BookmarkPlus className="w-5 h-5" />Буду учить
        </button>
        <button onClick={() => void leave(1)}
          className="flex-1 min-h-14 flex items-center justify-center gap-2 rounded-2xl bg-card hover:bg-secondary font-medium transition-colors">
          <Check className="w-5 h-5" />Знаю
        </button>
      </div>
    </div>
  )
}
