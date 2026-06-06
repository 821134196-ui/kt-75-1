import { ISimilarity } from './ISimilarity';

export class InnerProductSimilarity implements ISimilarity {
  name = 'inner-product';

  compute(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Vector dimensions do not match');
    }

    let dotProduct = 0;
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
    }
    return dotProduct;
  }

  isBetter(a: number, b: number): boolean {
    return a > b;
  }
}
