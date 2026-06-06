import { create } from 'zustand';
import type { ImageItem, Category, SearchResult, DeduplicationTask } from '../../shared/types';

interface AppState {
  images: ImageItem[];
  categories: Category[];
  searchResults: SearchResult[];
  deduplicationTasks: DeduplicationTask[];
  selectedCategory: string | null;
  isLoading: boolean;
  stats: {
    totalImages: number;
    totalCategories: number;
    totalSize: number;
    indexedCount: number;
  };

  setImages: (images: ImageItem[]) => void;
  setCategories: (categories: Category[]) => void;
  setSearchResults: (results: SearchResult[]) => void;
  setDeduplicationTasks: (tasks: DeduplicationTask[]) => void;
  setSelectedCategory: (id: string | null) => void;
  setIsLoading: (loading: boolean) => void;
  setStats: (stats: Partial<AppState['stats']>) => void;
  
  addImage: (image: ImageItem) => void;
  removeImage: (id: string) => void;
}

export const useAppStore = create<AppState>((set) => ({
  images: [],
  categories: [],
  searchResults: [],
  deduplicationTasks: [],
  selectedCategory: null,
  isLoading: false,
  stats: {
    totalImages: 0,
    totalCategories: 0,
    totalSize: 0,
    indexedCount: 0,
  },

  setImages: (images) => set({ images }),
  setCategories: (categories) => set({ categories }),
  setSearchResults: (searchResults) => set({ searchResults }),
  setDeduplicationTasks: (deduplicationTasks) => set({ deduplicationTasks }),
  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setStats: (stats) => set((state) => ({ stats: { ...state.stats, ...stats } })),

  addImage: (image) => set((state) => ({
    images: [image, ...state.images],
  })),

  removeImage: (id) => set((state) => ({
    images: state.images.filter((img) => img.id !== id),
  })),
}));
