import { ISimilarity } from './ISimilarity';

export class EuclideanDistance implements ISimilarity {
  name = 'euclidean';

  compute(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Vector dimensions do not match');
    }

    let sum = 0;
    for (let i = 0; i < a.length; i++) {
      const diff = a[i] - b[i];
      sum += diff * diff;
    }
    return Math.sqrt(sum);
  }

  normalize(score: number): number {
    return 1 / (1 + score);
  }

  isBetter(a: number, b: number): boolean {
    return a < b;
  }
}
