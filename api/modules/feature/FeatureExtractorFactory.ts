import { IFeatureExtractor } from './IFeatureExtractor';
import { StubResnetExtractor } from './StubResnetExtractor';

export class FeatureExtractorFactory {
  private static extractors = new Map<string, IFeatureExtractor>();
  private static initialized = false;

  static register(extractor: IFeatureExtractor): void {
    this.extractors.set(extractor.modelId, extractor);
  }

  static get(modelId: string): IFeatureExtractor {
    if (!this.initialized) {
      this.initializeDefaults();
    }
    
    const extractor = this.extractors.get(modelId);
    if (!extractor) {
      throw new Error(`Feature extractor ${modelId} not found`);
    }
    return extractor;
  }

  static list(): IFeatureExtractor[] {
    if (!this.initialized) {
      this.initializeDefaults();
    }
    return Array.from(this.extractors.values());
  }

  static getDefault(): IFeatureExtractor {
    if (!this.initialized) {
      this.initializeDefaults();
    }
    return this.extractors.values().next().value;
  }

  private static initializeDefaults(): void {
    this.register(new StubResnetExtractor());
    this.initialized = true;
  }
}
