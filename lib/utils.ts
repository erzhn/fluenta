import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Цвет для текста: в светлой теме темнее, чтобы читался на белом (--tone в globals.css). */
export const textTone = (color: string) => `color-mix(in oklab, ${color}, var(--tone))`
