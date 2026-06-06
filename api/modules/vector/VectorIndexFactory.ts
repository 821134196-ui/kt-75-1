import { IVectorIndex } from './indexes/IVectorIndex';
import { BruteForceIndex } from './indexes/BruteForceIndex';
import { HNSWIndex } from './indexes/HNSWIndex';
import { SimilarityFactory, SimilarityType } from './SimilarityFactory';

export type IndexType = 'brute-force' | 'hnsw' | 'ivf';

export interface IndexOptions {
  type: IndexType;
  dimension: number;
  distance?: SimilarityType;
  hnsw?: {
    M?: number;
    efConstruction?: number;
    efSearch?: number;
  };
}

export class VectorIndexFactory {
  private static registry = new Map<string, new (dimension: number, options?: any) => IVectorIndex>();

  static register(name: string, implementation: new (dimension: number, options?: any) => IVectorIndex): void {
    this.registry.set(name, implementation);
  }

  static create(options: IndexOptions): IVectorIndex {
    const Constructor = this.registry.get(options.type);
    const similarity = options.distance ? SimilarityFactory.create(options.distance) : undefined;

    if (Constructor) {
      return new Constructor(options.dimension, options);
    }

    switch (options.type) {
      case 'brute-force':
        return new BruteForceIndex(options.dimension, similarity);
      case 'hnsw':
        return new HNSWIndex(options.dimension, options.hnsw, similarity);
      case 'ivf':
      default:
        throw new Error(`Unknown index type: ${options.type}`);
    }
  }

  static listAvailable(): string[] {
    return ['brute-force', 'hnsw', ...this.registry.keys()];
  }
}
