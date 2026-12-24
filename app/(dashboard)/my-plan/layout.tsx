import type { ReactNode } from 'react'
import { sectionMetadata } from '@/lib/section-metadata'

export const metadata = sectionMetadata('/my-plan')

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
