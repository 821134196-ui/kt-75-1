import { ImageInput } from './IFeatureExtractor';

export interface IPerceptualHash {
  readonly algorithm: string;
  readonly hashSize: number;

  compute(image: ImageInput): Promise<string>;

  distance(hash1: string, hash2: string): number;
}
