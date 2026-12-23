import { Briefcase, GraduationCap, MessagesSquare, Type, type LucideIcon } from 'lucide-react'
import type { LessonInfo } from './lessons-data'

export type ModuleId = 'business' | 'academic' | 'speaking' | 'grammar'
export interface ModuleCourse { id: ModuleId; lessons: LessonInfo[] }

export const MODULES: { id: ModuleId; title: string; tab: string; description: string; icon: LucideIcon; levels: string }[] = [
  {
    id: 'business', title: 'Business English', tab: 'Деловой', icon: Briefcase, levels: 'B1–C1',
    description: 'Деловая коммуникация: переговоры, презентации, отчёты',
  },
  {
    id: 'academic', title: 'Academic Writing', tab: 'Академический', icon: GraduationCap, levels: 'B2–C1',
    description: 'IELTS и TOEFL: эссе, письма, академический стиль',
  },
  {
    id: 'speaking', title: 'Speaking Club', tab: 'Разговорный', icon: MessagesSquare, levels: 'A2–C1',
    description: 'Разговорная практика: дискуссии, истории, переговоры',
  },
  {
    id: 'grammar', title: 'Grammar Deep Dive', tab: 'Грамматика', icon: Type, levels: 'B1–C1',
    description: 'Глубокое погружение: артикли, времена, условные, инверсия',
  },
]
