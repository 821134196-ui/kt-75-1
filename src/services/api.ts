import type { ImageItem, Category, SearchResponse, DeduplicationTask, ModelInfo } from '../../shared/types';

const API_BASE = '/api';

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }

  return response.json();
}

export const galleryApi = {
  listImages: (params: { page?: number; pageSize?: number; categoryId?: string } = {}) => {
    const query = new URLSearchParams(params as any);
    return request<{ images: ImageItem[]; total: number }>(`/gallery/images?${query}`);
  },

  getImage: (id: string) => {
    return request<ImageItem>(`/gallery/images/${id}`);
  },

  uploadImages: (files: File[], categoryId?: string) => {
    const formData = new FormData();
    files.forEach(file => formData.append('images', file));
    if (categoryId) formData.append('categoryId', categoryId);
    
    return request<{ images: ImageItem[]; count: number }>('/gallery/images', {
      method: 'POST',
      body: formData,
      headers: {},
    });
  },

  deleteImage: (id: string) => {
    return request<{ success: boolean }>(`/gallery/images/${id}`, { method: 'DELETE' });
  },

  listCategories: () => {
    return request<Category[]>('/gallery/categories');
  },

  createCategory: (name: string, parentId?: string) => {
    return request<Category>('/gallery/categories', {
      method: 'POST',
      body: JSON.stringify({ name, parentId }),
    });
  },

  getStats: () => {
    return request<{
      totalImages: number;
      totalCategories: number;
      totalSize: number;
      indexedCount: number;
      indexType: string;
      dimension: number;
    }>('/gallery/stats');
  },
};

export const searchApi = {
  searchByImage: (file: File, options: { topK?: number; threshold?: number } = {}) => {
    const formData = new FormData();
    formData.append('image', file);
    if (options.topK) formData.append('topK', String(options.topK));
    if (options.threshold) formData.append('threshold', String(options.threshold));
    
    return request<SearchResponse>('/search/image', {
      method: 'POST',
      body: formData,
      headers: {},
    });
  },

  searchByImageId: (imageId: string, options: { topK?: number; threshold?: number } = {}) => {
    const formData = new FormData();
    formData.append('imageId', imageId);
    if (options.topK) formData.append('topK', String(options.topK));
    if (options.threshold) formData.append('threshold', String(options.threshold));
    
    return request<SearchResponse>('/search/image', {
      method: 'POST',
      body: formData,
      headers: {},
    });
  },

  getIndexStats: () => {
    return request<{ indexedCount: number; indexType: string; dimension: number }>('/search/stats');
  },

  rebuildIndex: () => {
    return request<{ success: boolean }>('/search/rebuild', { method: 'POST' });
  },
};

export const deduplicationApi = {
  listTasks: () => {
    return request<DeduplicationTask[]>('/deduplication/tasks');
  },

  getTask: (id: string) => {
    return request<DeduplicationTask>(`/deduplication/tasks/${id}`);
  },

  createTask: (options: { name?: string; similarityThreshold?: number } = {}) => {
    return request<DeduplicationTask>('/deduplication/tasks', {
      method: 'POST',
      body: JSON.stringify(options),
    });
  },

  deleteTask: (id: string) => {
    return request<{ success: boolean }>(`/deduplication/tasks/${id}`, { method: 'DELETE' });
  },
};

export const modelsApi = {
  listFeatureExtractors: () => {
    return request<ModelInfo[]>('/models/feature-extractors');
  },

  listSimilarities: () => {
    return request<string[]>('/models/similarities');
  },

  listIndexTypes: () => {
    return request<string[]>('/models/index-types');
  },
};
