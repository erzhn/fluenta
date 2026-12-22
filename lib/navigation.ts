import {
  AlignLeft, Award, BarChart2, BookMarked, BookOpen, Brain, Calendar, FileText, GraduationCap,
  Headphones, LayoutDashboard, Layers, Link2, MessageSquare, Mic, PenLine, Puzzle, Quote,
  StickyNote, TrendingUp, Trophy, Volume2, Zap, type LucideIcon,
} from 'lucide-react'

export interface NavItem { href: string; icon: LucideIcon; label: string }

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Обучение',
    items: [
      { href: '/dashboard', icon: LayoutDashboard, label: 'Главная' },
      { href: '/ai-tutor',  icon: Brain,           label: 'AI-репетитор' },
      { href: '/lessons',   icon: BookOpen,        label: 'Уроки' },
      { href: '/modules',   icon: Trophy,          label: 'Модули' },
      { href: '/my-plan',   icon: Calendar,        label: 'Мой план' },
    ],
  },
  {
    label: 'Слова',
    items: [
      { href: '/vocabulary',     icon: Layers,        label: 'Словарь' },
      { href: '/phrasal-verbs',  icon: Link2,         label: 'Фразовые глаголы' },
      { href: '/idioms',         icon: MessageSquare, label: 'Идиомы' },
      { href: '/collocations',   icon: Quote,         label: 'Коллокации' },
      { href: '/word-formation', icon: Puzzle,        label: 'Словообразование' },
    ],
  },
  {
    label: 'Навыки',
    items: [
      { href: '/grammar',          icon: GraduationCap, label: 'Грамматика' },
      { href: '/writing',          icon: PenLine,       label: 'Письмо' },
      { href: '/reading',          icon: FileText,      label: 'Чтение' },
      { href: '/reading-speed',    icon: Zap,           label: 'Скорость чтения' },
      { href: '/listening',        icon: Headphones,    label: 'Аудирование' },
      { href: '/dictation',        icon: Volume2,       label: 'Диктант' },
      { href: '/pronunciation',    icon: Mic,           label: 'Произношение' },
      { href: '/ielts-speaking',   icon: BookMarked,    label: 'IELTS Speaking' },
      { href: '/sentence-builder', icon: AlignLeft,     label: 'Конструктор' },
      { href: '/mini-stories',     icon: BookOpen,      label: 'Мини-истории' },
    ],
  },
  {
    label: 'Прогресс',
    items: [
      { href: '/progress',     icon: TrendingUp, label: 'Прогресс' },
      { href: '/achievements', icon: Award,      label: 'Достижения' },
      { href: '/level-test',   icon: BarChart2,  label: 'Тест уровня' },
      { href: '/notes',        icon: StickyNote, label: 'Заметки' },
    ],
  },
]

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function pageTitle(pathname: string): string {
  if (isActivePath(pathname, '/profile')) return 'Профиль'
  if (isActivePath(pathname, '/dashboard')) return 'Fluenta'
  return NAV_GROUPS.flatMap((g) => g.items).find((i) => isActivePath(pathname, i.href))?.label ?? 'Fluenta'
}
