import type { EducationalContent } from '@/domain/types'
import { H01 } from './h01'
import { H02 } from './h02'
import { H16 } from './h16'

/** Hadiths that carry a full demonstration lesson. Every other hadith shows labelled placeholders. */
export const DEMO_CONTENT: Record<number, EducationalContent> = { 1: H01, 2: H02, 16: H16 }
