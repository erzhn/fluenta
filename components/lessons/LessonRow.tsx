import { ArrowRight, CircleCheck, Lock } from 'lucide-react'
import type { Lesson } from '@/lib/lessons-data'

export function LessonRow({ lesson, unlocked, completed, onClick }: {
  lesson: Lesson
  unlocked: boolean
  completed: boolean
  onClick: () => void
}) {
  return (
    <li className="border-t border-border first:border-t-0">
      <button onClick={onClick} disabled={!unlocked}
        className={`w-full flex items-center gap-4 py-3.5 text-left ${unlocked ? 'hover:text-primary' : 'text-muted-foreground cursor-not-allowed'}`}>
        <span className="flex-1 min-w-0">
          <span className="block font-semibold break-words">{lesson.title}</span>
          <span className="block text-sm text-muted-foreground mt-0.5">{lesson.duration}</span>
        </span>
        {completed ? <CircleCheck className="w-6 h-6 text-success" /> : unlocked ? <ArrowRight className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
        <span className="sr-only">{completed ? 'Пройден' : unlocked ? '' : 'Закрыт'}</span>
      </button>
    </li>
  )
}
