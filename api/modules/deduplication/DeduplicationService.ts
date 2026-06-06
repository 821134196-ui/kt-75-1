import { v4 as uuidv4 } from 'uuid';
import type { DeduplicationGroup, DeduplicationTask, ImageItem } from '../../../shared/types';
import { CosineSimilarity } from '../vector/similarities/CosineSimilarity';

export class DeduplicationService {
  private tasks: Map<string, DeduplicationTask> = new Map();
  private similarity: CosineSimilarity = new CosineSimilarity();

  async createTask(
    name: string,
    similarityThreshold: number,
    categoryIds?: string[]
  ): Promise<DeduplicationTask> {
    const task: DeduplicationTask = {
      id: uuidv4(),
      name,
      status: 'pending',
      progress: 0,
      similarityThreshold,
      categoryIds,
      groups: [],
      createdAt: Date.now(),
    };

    this.tasks.set(task.id, task);
    return task;
  }

  async runTask(
    taskId: string,
    images: ImageItem[],
    featureVectors: Map<string, number[]>
  ): Promise<DeduplicationTask> {
    const task = this.tasks.get(taskId);
    if (!task) {
      throw new Error('Task not found');
    }

    task.status = 'processing';
    task.progress = 0;

    const groups = await this.findDuplicates(
      images,
      featureVectors,
      task.similarityThreshold,
      (progress) => {
        task.progress = progress;
      }
    );

    task.groups = groups;
    task.status = 'completed';
    task.progress = 100;
    task.completedAt = Date.now();

    return task;
  }

  private async findDuplicates(
    images: ImageItem[],
    featureVectors: Map<string, number[]>,
    threshold: number,
    onProgress?: (progress: number) => void
  ): Promise<DeduplicationGroup[]> {
    const groups: DeduplicationGroup[] = [];
    const processed = new Set<string>();
    const total = images.length;
    let completed = 0;

    for (let i = 0; i < images.length; i++) {
      const imageA = images[i];
      if (processed.has(imageA.id)) continue;

      const vectorA = featureVectors.get(imageA.id);
      if (!vectorA) continue;

      const groupImages: { imageId: string; similarity: number }[] = [];

      for (let j = i + 1; j < images.length; j++) {
        const imageB = images[j];
        if (processed.has(imageB.id)) continue;

        const vectorB = featureVectors.get(imageB.id);
        if (!vectorB) continue;

        const similarity = this.similarity.compute(vectorA, vectorB);
        const normalizedSimilarity = this.similarity.normalize(similarity);

        if (normalizedSimilarity >= threshold) {
          groupImages.push({
            imageId: imageB.id,
            similarity: normalizedSimilarity,
          });
          processed.add(imageB.id);
        }
      }

      if (groupImages.length > 0) {
        groupImages.unshift({
          imageId: imageA.id,
          similarity: 1.0,
        });

        const avgSimilarity = groupImages.reduce((sum, g) => sum + g.similarity, 0) / groupImages.length;

        const group: DeduplicationGroup = {
          id: uuidv4(),
          representativeId: imageA.id,
          avgSimilarity,
          size: groupImages.length,
          images: groupImages,
          detectedAt: Date.now(),
        };

        groups.push(group);
      }

      processed.add(imageA.id);
      completed++;
      
      if (onProgress) {
        onProgress(Math.round((completed / total) * 100));
      }

      await new Promise(resolve => setTimeout(resolve, 0));
    }

    return groups;
  }

  async getTask(taskId: string): Promise<DeduplicationTask | null> {
    return this.tasks.get(taskId) || null;
  }

  async listTasks(): Promise<DeduplicationTask[]> {
    return Array.from(this.tasks.values());
  }

  async deleteTask(taskId: string): Promise<boolean> {
    return this.tasks.delete(taskId);
  }

  clusterByDBSCAN(
    images: ImageItem[],
    featureVectors: Map<string, number[]>,
    eps: number = 0.3,
    minPts: number = 3
  ): DeduplicationGroup[] {
    const groups: DeduplicationGroup[] = [];
    const visited = new Set<string>();
    const clustered = new Set<string>();

    for (const image of images) {
      if (visited.has(image.id)) continue;
      visited.add(image.id);

      const vector = featureVectors.get(image.id);
      if (!vector) continue;

      const neighbors = this.findNeighbors(image, vector, images, featureVectors, eps);

      if (neighbors.length >= minPts) {
        const clusterImages: { imageId: string; similarity: number }[] = [];
        const queue = [...neighbors];

        while (queue.length > 0) {
          const neighborId = queue.shift()!;
          
          if (!visited.has(neighborId)) {
            visited.add(neighborId);
            const neighborVector = featureVectors.get(neighborId);
            if (neighborVector) {
              const neighborImage = images.find(img => img.id === neighborId);
              if (neighborImage) {
                const newNeighbors = this.findNeighbors(
                  neighborImage, 
                  neighborVector, 
                  images, 
                  featureVectors, 
                  eps
                );
                if (newNeighbors.length >= minPts) {
                  queue.push(...newNeighbors.filter(n => !visited.has(n)));
                }
              }
            }
          }

          if (!clustered.has(neighborId)) {
            clustered.add(neighborId);
            const sim = this.similarity.compute(vector, featureVectors.get(neighborId)!);
            clusterImages.push({
              imageId: neighborId,
              similarity: this.similarity.normalize(sim),
            });
          }
        }

        if (clusterImages.length > 0) {
          const avgSimilarity = clusterImages.reduce((sum, g) => sum + g.similarity, 0) / clusterImages.length;
          
          groups.push({
            id: uuidv4(),
            representativeId: image.id,
            avgSimilarity,
            size: clusterImages.length,
            images: clusterImages,
            detectedAt: Date.now(),
          });
        }
      }
    }

    return groups;
  }

  private findNeighbors(
    queryImage: ImageItem,
    queryVector: number[],
    images: ImageItem[],
    featureVectors: Map<string, number[]>,
    eps: number
  ): string[] {
    const neighbors: string[] = [];

    for (const image of images) {
      if (image.id === queryImage.id) continue;

      const vector = featureVectors.get(image.id);
      if (!vector) continue;

      const distance = 1 - this.similarity.compute(queryVector, vector);
      if (distance <= eps) {
        neighbors.push(image.id);
      }
    }

    return neighbors;
  }
}
