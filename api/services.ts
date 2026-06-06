import { GalleryService } from './modules/gallery/GalleryService';
import { SearchOrchestrator } from './modules/search/SearchOrchestrator';
import { DeduplicationService } from './modules/deduplication/DeduplicationService';

export const galleryService = new GalleryService();
export const searchOrchestrator = new SearchOrchestrator(galleryService);
export const deduplicationService = new DeduplicationService();
