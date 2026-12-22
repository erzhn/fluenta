import {
  ArrowLeftRight, Bookmark, BookOpen, BookOpenText, BookText, CalendarDays, ChartNoAxesColumn, ClipboardCheck,
  Gauge, Headphones, House, Keyboard, LayoutGrid, Lightbulb, Link, MessageSquare, Mic, PenLine, Puzzle, Speech,
  SpellCheck, StickyNote, Trophy, Wrench, type LucideIcon,
} from 'lucide-react'

export interface NavItem { href: string; icon: LucideIcon; label: string }

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Обучение',
    items: [
      { href: '/dashboard', icon: House,             label: 'Главная' },
      { href: '/ai-tutor',  icon: MessageSquare,     label: 'AI-репетитор' },
      { href: '/lessons',   icon: BookOpen,          label: 'Уроки' },
      { href: '/modules',   icon: LayoutGrid,        label: 'Модули' },
      { href: '/my-plan',   icon: CalendarDays,      label: 'Мой план' },
    ],
  },
  {
    label: 'Слова',
    items: [
      { href: '/vocabulary',     icon: Bookmark,          label: 'Словарь' },
      { href: '/phrasal-verbs',  icon: ArrowLeftRight,    label: 'Фразовые глаголы' },
      { href: '/idioms',         icon: Lightbulb,         label: 'Идиомы' },
      { href: '/collocations',   icon: Link,              label: 'Коллокации' },
      { href: '/word-formation', icon: Puzzle,            label: 'Словообразование' },
    ],
  },
  {
    label: 'Навыки',
    items: [
      { href: '/grammar',          icon: SpellCheck,        label: 'Грамматика' },
      { href: '/writing',          icon: PenLine,           label: 'Письмо' },
      { href: '/reading',          icon: BookText,          label: 'Чтение' },
      { href: '/reading-speed',    icon: Gauge,             label: 'Скорость чтения' },
      { href: '/listening',        icon: Headphones,        label: 'Аудирование' },
      { href: '/dictation',        icon: Keyboard,          label: 'Диктант' },
      { href: '/pronunciation',    icon: Mic,               label: 'Произношение' },
      { href: '/ielts-speaking',   icon: Speech,            label: 'IELTS Speaking' },
      { href: '/sentence-builder', icon: Wrench,            label: 'Конструктор' },
      { href: '/mini-stories',     icon: BookOpenText,      label: 'Мини-истории' },
    ],
  },
  {
    label: 'Прогресс',
    items: [
      { href: '/progress',     icon: ChartNoAxesColumn, label: 'Прогресс' },
      { href: '/achievements', icon: Trophy,            label: 'Достижения' },
      { href: '/level-test',   icon: ClipboardCheck,    label: 'Тест уровня' },
      { href: '/notes',        icon: StickyNote,        label: 'Заметки' },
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
