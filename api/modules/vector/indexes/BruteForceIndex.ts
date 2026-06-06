import { IVectorIndex, VectorItem, SearchResult } from './IVectorIndex';
import { ISimilarity } from '../similarities/ISimilarity';
import { CosineSimilarity } from '../similarities/CosineSimilarity';

export class BruteForceIndex implements IVectorIndex {
  name = 'brute-force';
  dimension: number;
  private items: Map<string, VectorItem> = new Map();
  private similarity: ISimilarity;

  constructor(dimension: number, similarity?: ISimilarity) {
    this.dimension = dimension;
    this.similarity = similarity || new CosineSimilarity();
  }

  async build(vectors: VectorItem[]): Promise<void> {
    this.items.clear();
    for (const item of vectors) {
      if (item.vector.length !== this.dimension) {
        throw new Error(`Vector dimension mismatch`);
      }
      this.items.set(item.id, item);
    }
  }

  async add(item: VectorItem): Promise<void> {
    if (item.vector.length !== this.dimension) {
      throw new Error(`Vector dimension mismatch`);
    }
    this.items.set(item.id, item);
  }

  async addBatch(items: VectorItem[]): Promise<void> {
    for (const item of items) {
      await this.add(item);
    }
  }

  async search(
    query: number[],
    topK: number,
    threshold?: number
  ): Promise<SearchResult[]> {
    if (query.length !== this.dimension) {
      throw new Error(`Query vector dimension mismatch`);
    }

    const results: SearchResult[] = [];

    for (const [id, item] of this.items) {
      const score = this.similarity.compute(query, item.vector);
      
      if (threshold !== undefined) {
        const normalizedScore = this.similarity.normalize 
          ? this.similarity.normalize(score)
          : score;
        
        if (this.similarity.isBetter(normalizedScore, threshold)) {
          results.push({
            id,
            score,
            metadata: item.metadata,
          });
        }
      } else {
        results.push({
          id,
          score,
          metadata: item.metadata,
        });
      }
    }

    results.sort((a, b) => {
      if (this.similarity.isBetter(a.score, b.score)) return -1;
      if (this.similarity.isBetter(b.score, a.score)) return 1;
      return 0;
    });

    return results.slice(0, topK);
  }

  async delete(id: string): Promise<void> {
    this.items.delete(id);
  }

  async save(path: string): Promise<void> {
    const data = {
      dimension: this.dimension,
      items: Array.from(this.items.values()),
    };
    const fs = await import('fs/promises');
    await fs.writeFile(path, JSON.stringify(data));
  }

  async load(path: string): Promise<void> {
    const fs = await import('fs/promises');
    const data = JSON.parse(await fs.readFile(path, 'utf-8'));
    this.dimension = data.dimension;
    this.items.clear();
    for (const item of data.items) {
      this.items.set(item.id, item);
    }
  }

  get size(): number {
    return this.items.size;
  }
}
