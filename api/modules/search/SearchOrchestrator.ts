import { v4 as uuidv4 } from 'uuid';
import { GalleryService } from '../gallery/GalleryService';
import { FeatureExtractorFactory } from '../feature/FeatureExtractorFactory';
import { VectorIndexFactory, IndexOptions } from '../vector/VectorIndexFactory';
import { IVectorIndex, VectorItem } from '../vector/indexes/IVectorIndex';
import type { SearchRequest, SearchResponse, SearchResult } from '../../../shared/types';

export class SearchOrchestrator {
  private galleryService: GalleryService;
  private vectorIndex: IVectorIndex;
  private featureVectors: Map<string, number[]> = new Map();

  constructor(galleryService: GalleryService, indexOptions?: IndexOptions) {
    this.galleryService = galleryService;
    
    const options: IndexOptions = indexOptions || {
      type: 'hnsw',
      dimension: 512,
      distance: 'cosine',
      hnsw: {
        M: 16,
        efConstruction: 200,
        efSearch: 50,
      },
    };
    
    this.vectorIndex = VectorIndexFactory.create(options);
  }

  async indexImage(imageId: string, imageBuffer: Buffer): Promise<void> {
    const extractor = FeatureExtractorFactory.getDefault();
    const feature = await extractor.extract(imageBuffer);
    
    this.featureVectors.set(imageId, feature.vector);
    
    const vectorItem: VectorItem = {
      id: imageId,
      vector: feature.vector,
      metadata: { imageId },
    };
    
    await this.vectorIndex.add(vectorItem);
  }

  async indexImageBatch(items: { imageId: string; buffer: Buffer }[]): Promise<void> {
    const extractor = FeatureExtractorFactory.getDefault();
    const vectorItems: VectorItem[] = [];

    for (const item of items) {
      const feature = await extractor.extract(item.buffer);
      this.featureVectors.set(item.imageId, feature.vector);
      vectorItems.push({
        id: item.imageId,
        vector: feature.vector,
        metadata: { imageId: item.imageId },
      });
    }

    await this.vectorIndex.addBatch(vectorItems);
  }

  async search(request: SearchRequest): Promise<SearchResponse> {
    const startTime = Date.now();
    const queryId = uuidv4();

    let queryVector: number[];
    
    if (request.imageId) {
      const cached = this.featureVectors.get(request.imageId);
      if (cached) {
        queryVector = cached;
      } else {
        throw new Error('Image not indexed');
      }
    } else if (request.image) {
      const extractor = FeatureExtractorFactory.getDefault();
      const arrayBuffer = await request.image.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const feature = await extractor.extract(buffer);
      queryVector = feature.vector;
    } else {
      throw new Error('Either image or imageId must be provided');
    }

    const topK = request.topK || 10;
    const threshold = request.threshold;
    
    const results = await this.vectorIndex.search(queryVector, topK, threshold);

    const searchResults: SearchResult[] = [];
    for (const result of results) {
      const image = await this.galleryService.getImage(result.id);
      if (image) {
        searchResults.push({
          image,
          similarity: result.score,
          hitRegion: request.region ? {
            x: 0,
            y: 0,
            width: image.width,
            height: image.height,
          } : undefined,
        });
      }
    }

    const duration = Date.now() - startTime;

    return {
      queryId,
      total: searchResults.length,
      results: searchResults,
      duration,
    };
  }

  async rebuildIndex(): Promise<void> {
    const { images } = await this.galleryService.listImages({ pageSize: 10000 });
    const vectorItems: VectorItem[] = [];

    for (const image of images) {
      const vector = this.featureVectors.get(image.id);
      if (vector) {
        vectorItems.push({
          id: image.id,
          vector,
          metadata: { imageId: image.id },
        });
      }
    }

    await this.vectorIndex.build(vectorItems);
  }

  getIndexStats(): {
    indexedCount: number;
    indexType: string;
    dimension: number;
  } {
    return {
      indexedCount: this.featureVectors.size,
      indexType: this.vectorIndex.name,
      dimension: this.vectorIndex.dimension,
    };
  }
}
