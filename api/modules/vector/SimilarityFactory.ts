import { ISimilarity } from './similarities/ISimilarity';
import { CosineSimilarity } from './similarities/CosineSimilarity';
import { InnerProductSimilarity } from './similarities/InnerProductSimilarity';
import { EuclideanDistance } from './similarities/EuclideanDistance';

export type SimilarityType = 'cosine' | 'inner-product' | 'euclidean';

export class SimilarityFactory {
  private static registry = new Map<string, new () => ISimilarity>();

  static register(name: string, implementation: new () => ISimilarity): void {
    this.registry.set(name, implementation);
  }

  static create(type: SimilarityType | string): ISimilarity {
    const Constructor = this.registry.get(type);
    if (Constructor) {
      return new Constructor();
    }

    switch (type) {
      case 'cosine':
        return new CosineSimilarity();
      case 'inner-product':
        return new InnerProductSimilarity();
      case 'euclidean':
        return new EuclideanDistance();
      default:
        throw new Error(`Unknown similarity type: ${type}`);
    }
  }

  static listAvailable(): string[] {
    return ['cosine', 'inner-product', 'euclidean', ...this.registry.keys()];
  }
}
