export type CartLineProduct = {
  id: string;
  name: string;
  price: number;
  category: string;
  /** Resolved display URL (works even when DB had missing /images/prime paths). */
  image: string;
};
