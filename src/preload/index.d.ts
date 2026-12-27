import type { MemeMateAPI } from '@shared/types'

declare global {
  interface Window {
    memeMate: MemeMateAPI
  }
}

export {}
