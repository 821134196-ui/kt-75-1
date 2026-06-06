import { v4 as uuidv4 } from 'uuid';
import type { ImageItem, Category } from '../../../shared/types';

export class GalleryService {
  private images: Map<string, ImageItem> = new Map();
  private categories: Map<string, Category> = new Map();

  constructor() {
    this.initializeMockData();
  }

  private initializeMockData(): void {
    const defaultCategory: Category = {
      id: 'default',
      name: '默认图库',
      path: '/default',
      imageCount: 0,
      createdAt: Date.now(),
    };
    this.categories.set('default', defaultCategory);
  }

  async addImage(imageData: Omit<ImageItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<ImageItem> {
    const id = uuidv4();
    const now = Date.now();
    
    const image: ImageItem = {
      ...imageData,
      id,
      createdAt: now,
      updatedAt: now,
    };
    
    this.images.set(id, image);
    
    if (image.categoryId) {
      const category = this.categories.get(image.categoryId);
      if (category) {
        category.imageCount++;
      }
    }
    
    return image;
  }

  async getImage(id: string): Promise<ImageItem | null> {
    return this.images.get(id) || null;
  }

  async listImages(options: {
    page?: number;
    pageSize?: number;
    categoryId?: string;
    tags?: string[];
  } = {}): Promise<{ images: ImageItem[]; total: number }> {
    let filtered = Array.from(this.images.values());
    
    if (options.categoryId) {
      filtered = filtered.filter(img => img.categoryId === options.categoryId);
    }
    
    if (options.tags && options.tags.length > 0) {
      filtered = filtered.filter(img => 
        options.tags!.every(tag => img.tags.includes(tag))
      );
    }
    
    const total = filtered.length;
    
    const page = options.page || 1;
    const pageSize = options.pageSize || 20;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    
    return {
      images: filtered.slice(start, end),
      total,
    };
  }

  async updateImage(id: string, updates: Partial<ImageItem>): Promise<ImageItem | null> {
    const image = this.images.get(id);
    if (!image) return null;
    
    const updated: ImageItem = {
      ...image,
      ...updates,
      updatedAt: Date.now(),
    };
    
    this.images.set(id, updated);
    return updated;
  }

  async deleteImage(id: string): Promise<boolean> {
    const image = this.images.get(id);
    if (!image) return false;
    
    if (image.categoryId) {
      const category = this.categories.get(image.categoryId);
      if (category) {
        category.imageCount--;
      }
    }
    
    return this.images.delete(id);
  }

  async addCategory(name: string, parentId?: string): Promise<Category> {
    const id = uuidv4();
    const parent = parentId ? this.categories.get(parentId) : null;
    const path = parent ? `${parent.path}/${id}` : `/${id}`;
    
    const category: Category = {
      id,
      name,
      parentId,
      path,
      imageCount: 0,
      createdAt: Date.now(),
    };
    
    this.categories.set(id, category);
    return category;
  }

  async getCategory(id: string): Promise<Category | null> {
    return this.categories.get(id) || null;
  }

  async listCategories(): Promise<Category[]> {
    return Array.from(this.categories.values());
  }

  async updateCategory(id: string, updates: Partial<Category>): Promise<Category | null> {
    const category = this.categories.get(id);
    if (!category) return null;
    
    const updated: Category = {
      ...category,
      ...updates,
    };
    
    this.categories.set(id, updated);
    return updated;
  }

  async deleteCategory(id: string): Promise<boolean> {
    return this.categories.delete(id);
  }

  getStats(): {
    totalImages: number;
    totalCategories: number;
    totalSize: number;
  } {
    let totalSize = 0;
    for (const image of this.images.values()) {
      totalSize += image.fileSize;
    }
    
    return {
      totalImages: this.images.size,
      totalCategories: this.categories.size,
      totalSize,
    };
  }
}
