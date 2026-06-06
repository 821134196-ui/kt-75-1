import { IVectorIndex, VectorItem, SearchResult } from './IVectorIndex';
import { ISimilarity } from '../similarities/ISimilarity';
import { CosineSimilarity } from '../similarities/CosineSimilarity';

interface HNSWNode {
  id: string;
  vector: number[];
  neighbors: string[][];
  metadata?: Record<string, any>;
}

interface HNSWOptions {
  M?: number;
  efConstruction?: number;
  efSearch?: number;
}

export class HNSWIndex implements IVectorIndex {
  name = 'hnsw';
  dimension: number;
  private nodes: Map<string, HNSWNode> = new Map();
  private similarity: ISimilarity;
  private M: number;
  private efConstruction: number;
  private efSearch: number;
  private maxLevel: number = 0;
  private entryPointId?: string;

  constructor(dimension: number, options: HNSWOptions = {}, similarity?: ISimilarity) {
    this.dimension = dimension;
    this.similarity = similarity || new CosineSimilarity();
    this.M = options.M || 16;
    this.efConstruction = options.efConstruction || 200;
    this.efSearch = options.efSearch || 50;
  }

  private getRandomLevel(): number {
    let level = 0;
    while (Math.random() < 1 / Math.E && level < 10) {
      level++;
    }
    return level;
  }

  private async searchLayer(
    query: number[],
    entryIds: string[],
    ef: number,
    level: number
  ): Promise<string[]> {
    const candidates = new Set(entryIds);
    const visited = new Set(entryIds);
    const results: string[] = [...entryIds];

    while (candidates.size > 0) {
      let bestCandidate: string | null = null;
      let bestScore = -Infinity;

      for (const id of candidates) {
        const node = this.nodes.get(id);
        if (!node) continue;
        const score = this.similarity.compute(query, node.vector);
        if (this.similarity.isBetter(score, bestScore)) {
          bestScore = score;
          bestCandidate = id;
        }
      }

      if (!bestCandidate) break;
      candidates.delete(bestCandidate);

      const node = this.nodes.get(bestCandidate);
      if (!node || !node.neighbors[level]) break;

      for (const neighborId of node.neighbors[level]) {
        if (visited.has(neighborId)) continue;
        visited.add(neighborId);

        const neighbor = this.nodes.get(neighborId);
        if (!neighbor) continue;

        const neighborScore = this.similarity.compute(query, neighbor.vector);
        
        if (results.length < ef) {
          results.push(neighborId);
          candidates.add(neighborId);
        } else {
          const worstResult = results.reduce((worst, id) => {
            const n = this.nodes.get(id);
            if (!n) return worst;
            const worstNode = this.nodes.get(worst);
            if (!worstNode) return id;
            const worstScore = this.similarity.compute(query, worstNode.vector);
            return this.similarity.isBetter(neighborScore, worstScore) ? id : worst;
          }, results[0]);

          const worstNode = this.nodes.get(worstResult);
          if (worstNode) {
            const worstScore = this.similarity.compute(query, worstNode.vector);
            if (this.similarity.isBetter(neighborScore, worstScore)) {
              const idx = results.indexOf(worstResult);
              if (idx > -1) results.splice(idx, 1);
              results.push(neighborId);
              candidates.add(neighborId);
            }
          }
        }
      }
    }

    return results;
  }

  async build(vectors: VectorItem[]): Promise<void> {
    this.nodes.clear();
    this.maxLevel = 0;
    this.entryPointId = undefined;

    for (const item of vectors) {
      await this.add(item);
    }
  }

  async add(item: VectorItem): Promise<void> {
    if (item.vector.length !== this.dimension) {
      throw new Error(`Vector dimension mismatch`);
    }

    const level = this.getRandomLevel();
    const node: HNSWNode = {
      id: item.id,
      vector: item.vector,
      neighbors: Array.from({ length: level + 1 }, () => []),
      metadata: item.metadata,
    };

    this.nodes.set(item.id, node);

    if (!this.entryPointId) {
      this.entryPointId = item.id;
      this.maxLevel = level;
      return;
    }

    let currentEntryId = this.entryPointId;
    let currentMaxLevel = this.maxLevel;

    for (let l = currentMaxLevel; l > level; l--) {
      const nearest = await this.searchLayer(item.vector, [currentEntryId], 1, l);
      if (nearest.length > 0) {
        currentEntryId = nearest[0];
      }
    }

    for (let l = Math.min(level, currentMaxLevel); l >= 0; l--) {
      const nearest = await this.searchLayer(item.vector, [currentEntryId], this.efConstruction, l);
      const m = l === 0 ? this.M * 2 : this.M;
      const selectedNeighbors = nearest.slice(0, m);

      node.neighbors[l] = selectedNeighbors;

      for (const neighborId of selectedNeighbors) {
        const neighbor = this.nodes.get(neighborId);
        if (neighbor) {
          if (!neighbor.neighbors[l]) {
            neighbor.neighbors[l] = [];
          }
          if (!neighbor.neighbors[l].includes(item.id)) {
            neighbor.neighbors[l].push(item.id);
            if (neighbor.neighbors[l].length > m) {
              neighbor.neighbors[l] = neighbor.neighbors[l].slice(0, m);
            }
          }
        }
      }

      if (nearest.length > 0) {
        currentEntryId = nearest[0];
      }
    }

    if (level > this.maxLevel) {
      this.entryPointId = item.id;
      this.maxLevel = level;
    }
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

    if (!this.entryPointId || this.nodes.size === 0) {
      return [];
    }

    let currentEntryId = this.entryPointId;

    for (let l = this.maxLevel; l > 0; l--) {
      const nearest = await this.searchLayer(query, [currentEntryId], 1, l);
      if (nearest.length > 0) {
        currentEntryId = nearest[0];
      }
    }

    const candidates = await this.searchLayer(query, [currentEntryId], Math.max(this.efSearch, topK), 0);

    const results: SearchResult[] = [];
    for (const id of candidates) {
      const node = this.nodes.get(id);
      if (!node) continue;

      const score = this.similarity.compute(query, node.vector);
      
      if (threshold !== undefined) {
        const normalizedScore = this.similarity.normalize 
          ? this.similarity.normalize(score)
          : score;
        
        if (this.similarity.isBetter(normalizedScore, threshold)) {
          results.push({ id, score, metadata: node.metadata });
        }
      } else {
        results.push({ id, score, metadata: node.metadata });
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
    this.nodes.delete(id);
  }

  async save(path: string): Promise<void> {
    const data = {
      dimension: this.dimension,
      M: this.M,
      efConstruction: this.efConstruction,
      efSearch: this.efSearch,
      maxLevel: this.maxLevel,
      entryPointId: this.entryPointId,
      nodes: Array.from(this.nodes.entries()).map(([id, node]) => ({
        id,
        vector: node.vector,
        neighbors: node.neighbors,
        metadata: node.metadata,
      })),
    };
    const fs = await import('fs/promises');
    await fs.writeFile(path, JSON.stringify(data));
  }

  async load(path: string): Promise<void> {
    const fs = await import('fs/promises');
    const data = JSON.parse(await fs.readFile(path, 'utf-8'));
    this.dimension = data.dimension;
    this.M = data.M;
    this.efConstruction = data.efConstruction;
    this.efSearch = data.efSearch;
    this.maxLevel = data.maxLevel;
    this.entryPointId = data.entryPointId;
    this.nodes.clear();
    for (const nodeData of data.nodes) {
      this.nodes.set(nodeData.id, {
        id: nodeData.id,
        vector: nodeData.vector,
        neighbors: nodeData.neighbors,
        metadata: nodeData.metadata,
      });
    }
  }

  get size(): number {
    return this.nodes.size;
  }
}
