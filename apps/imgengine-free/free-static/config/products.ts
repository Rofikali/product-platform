export interface FreeProductNavigationItem {
  readonly name: string
  readonly status: 'available' | 'planned'
  readonly path?: string
}

// Free is the only active product. Planned products deliberately have no
// destination: a disclosure must never imply that an unavailable product is
// ready to buy, use, or join.
export const products: readonly FreeProductNavigationItem[] = [
  { name: 'Free', status: 'available', path: '/' },
  { name: 'Pro', status: 'planned' },
  { name: 'Studio', status: 'planned' },
] as const
