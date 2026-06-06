export type ImageInput = string | Buffer | { buffer: Buffer; mimeType: string };

export interface ProcessedImage {
  data: Buffer;
  width: number;
  height: number;
  channels: number;
}

export interface FeatureVector {
  modelId: string;
  vector: number[];
  timestamp: number;
}

export interface IFeatureExtractor {
  readonly modelId: string;
  readonly modelName: string;
  readonly version: string;
  readonly dimension: number;
  readonly inputShape: number[];

  extract(image: ImageInput): Promise<FeatureVector>;

  extractBatch(images: ImageInput[]): Promise<FeatureVector[]>;

  preprocess(image: ImageInput): Promise<ProcessedImage>;
}
