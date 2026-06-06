import { ISimilarity } from './ISimilarity';

export class CosineSimilarity implements ISimilarity {
  name = 'cosine';

  compute(a: number[], b: number[]): number {
    if (a.length !== b.length) {
      throw new Error('Vector dimensions do not match');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    if (normA === 0 || normB === 0) {
      return 0;
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  normalize(score: number): number {
    return (score + 1) / 2;
  }

  isBetter(a: number, b: number): boolean {
    return a > b;
  }
}
