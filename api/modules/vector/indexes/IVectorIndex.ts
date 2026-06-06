export interface VectorItem {
  id: string;
  vector: number[];
  metadata?: Record<string, any>;
}

export interface SearchResult {
  id: string;
  score: number;
  metadata?: Record<string, any>;
}

export interface IVectorIndex {
  name: string;
  dimension: number;

  build(vectors: VectorItem[]): Promise<void>;

  add(item: VectorItem): Promise<void>;

  addBatch(items: VectorItem[]): Promise<void>;

  search(
    query: number[],
    topK: number,
    threshold?: number
  ): Promise<SearchResult[]>;

  delete(id: string): Promise<void>;

  save(path: string): Promise<void>;

  load(path: string): Promise<void>;
}
