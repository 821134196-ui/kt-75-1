import { IFeatureExtractor, ImageInput, ProcessedImage, FeatureVector } from './IFeatureExtractor';

export class StubResnetExtractor implements IFeatureExtractor {
  readonly modelId = 'stub-resnet50';
  readonly modelName = 'Stub ResNet50';
  readonly version = '1.0.0';
  readonly dimension = 512;
  readonly inputShape = [224, 224, 3];

  private seedMap = new Map<string, number>();

  async extract(image: ImageInput): Promise<FeatureVector> {
    await this.simulateLatency(30 + Math.random() * 50);

    const seed = this.getSeed(image);
    const vector = this.generateDeterministicVector(seed);

    const norm = Math.sqrt(vector.reduce((s, x) => s + x * x, 0));
    
    return {
      modelId: this.modelId,
      vector: vector.map(x => x / norm),
      timestamp: Date.now(),
    };
  }

  async extractBatch(images: ImageInput[]): Promise<FeatureVector[]> {
    return Promise.all(images.map(img => this.extract(img)));
  }

  async preprocess(image: ImageInput): Promise<ProcessedImage> {
    return {
      data: Buffer.alloc(224 * 224 * 3),
      width: 224,
      height: 224,
      channels: 3,
    };
  }

  private getSeed(image: ImageInput): number {
    const key = typeof image === 'string' 
      ? image 
      : 'buffer' in image 
        ? image.buffer.toString('base64').slice(0, 100)
        : image.toString('base64').slice(0, 100);

    if (!this.seedMap.has(key)) {
      this.seedMap.set(key, Math.random() * 10000);
    }
    return this.seedMap.get(key)!;
  }

  private generateDeterministicVector(seed: number): number[] {
    const vector: number[] = [];
    let currentSeed = seed;
    
    for (let i = 0; i < this.dimension; i++) {
      currentSeed = (currentSeed * 9301 + 49297) % 233280;
      const value = (currentSeed / 233280) * 2 - 1;
      vector.push(value);
    }
    
    return vector;
  }

  private async simulateLatency(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
