import React, { useState } from 'react';
import { Trash2, Search, Check } from 'lucide-react';
import type { ImageItem } from '../../shared/types';

interface ImageGridProps {
  images: ImageItem[];
  onDelete?: (id: string) => void;
  onSearchSimilar?: (id: string) => void;
  selectable?: boolean;
  onSelect?: (ids: string[]) => void;
}

export default function ImageGrid({ images, onDelete, onSearchSimilar, selectable = false, onSelect }: ImageGridProps) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
    onSelect?.(Array.from(newSelected));
  };

  if (images.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-4">
          <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-lg font-medium">暂无图片</p>
        <p className="text-sm mt-1">上传图片开始使用以图搜图功能</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      {images.map((image, index) => (
        <div
          key={image.id}
          className="group relative aspect-square rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-700 cursor-pointer animate-fade-in"
          style={{ animationDelay: `${index * 30}ms` }}
          onMouseEnter={() => setHoveredId(image.id)}
          onMouseLeave={() => setHoveredId(null)}
          onClick={() => selectable && toggleSelect(image.id)}
        >
          <img
            src={`https://picsum.photos/seed/${image.id}/400/400`}
            alt={image.originalName}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          <div className="absolute bottom-0 left-0 right-0 p-3 text-white transform translate-y-full group-hover:translate-y-0 transition-transform duration-300">
            <p className="text-sm font-medium truncate">{image.originalName}</p>
            <p className="text-xs text-white/70">{(image.fileSize / 1024 / 1024).toFixed(2)} MB</p>
          </div>

          {hoveredId === image.id && (
            <div className="absolute top-3 right-3 flex gap-2">
              {onSearchSimilar && (
                <button
                  onClick={(e) => { e.stopPropagation(); onSearchSimilar(image.id); }}
                  className="w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm flex items-center justify-center text-slate-600 hover:bg-white hover:text-primary-500 transition-colors shadow-lg"
                  title="搜索相似图片"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(image.id); }}
                  className="w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm flex items-center justify-center text-slate-600 hover:bg-red-500 hover:text-white transition-colors shadow-lg"
                  title="删除图片"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {selectable && selectedIds.has(image.id) && (
            <div className="absolute top-3 left-3 w-6 h-6 rounded-lg bg-primary-500 flex items-center justify-center shadow-lg">
              <Check className="w-4 h-4 text-white" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
