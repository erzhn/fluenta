import type { ReactNode } from 'react'
import { sectionMetadata } from '@/lib/section-metadata'

export const metadata = sectionMetadata('/sentence-builder')

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
