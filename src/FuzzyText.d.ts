import type { ComponentType, ReactNode } from 'react'

export interface FuzzyTextProps {
  children: ReactNode
  baseIntensity?: number
  hoverIntensity?: number
  enableHover?: boolean
  fontSize?: number | string
  fontWeight?: number
  fontFamily?: string
  gradient?: string[] | null
  className?: string
}

declare const FuzzyText: ComponentType<FuzzyTextProps>
export default FuzzyText
