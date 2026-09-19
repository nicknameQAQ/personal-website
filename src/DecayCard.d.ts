import type { ReactNode } from 'react'

export type DecayCardProps = {
  width?: number
  height?: number
  image?: string
  baseFrequency?: number
  numOctaves?: number
  seed?: number
  maxDisplacement?: number
  movementBound?: number
  children?: ReactNode
}

export default function DecayCard(props: DecayCardProps): ReactNode
