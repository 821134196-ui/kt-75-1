import { useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, Search, Image as ImageIcon, Sliders, Loader2 } from 'lucide-react';
import { searchApi, galleryApi } from '@/services/api';
import { useAppStore } from '@/store/appStore';
import type { SearchResult } from '../../shared/types';

export default function ImageSearch() {
  const [searchParams] = useSearchParams();
  const { setIsLoading } = useAppStore();
  const [queryImage, setQueryImage] = useState<string | null>(null);
  const [queryFile, setQueryFile] = useState<File | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [topK, setTopK] = useState(10);
  const [threshold, setThreshold] = useState(0.5);
  const [duration, setDuration] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setQueryFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setQueryImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      setResults([]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      setQueryFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setQueryImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      setResults([]);
    }
  };

  const handleSearch = async () => {
    if (!queryFile && !searchParams.get('imageId')) return;

    setIsSearching(true);
    setIsLoading(true);
    const startTime = Date.now();

    try {
      const imageId = searchParams.get('imageId');
      let response;
      
      if (queryFile) {
        response = await searchApi.searchByImage(queryFile, { topK, threshold });
      } else if (imageId) {
        response = await searchApi.searchByImageId(imageId, { topK, threshold });
        const image = await galleryApi.getImage(imageId);
        if (image) {
          setQueryImage(`https://picsum.photos/seed/${image.id}/400/400`);
        }
      }

      if (response) {
        setResults(response.results);
        setDuration(response.duration);
      }
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsSearching(false);
      setIsLoading(false);
    }
  };

  const getSimilarityColor = (sim: number) => {
    if (sim >= 0.9) return 'text-green-500';
    if (sim >= 0.7) return 'text-blue-500';
    if (sim >= 0.5) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getSimilarityWidth = (sim: number) => {
    return `${Math.max(5, sim * 100)}%`;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">查询图片</h3>
          
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {!queryImage ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              className="aspect-square rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 flex flex-col items-center justify-center cursor-pointer hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all duration-300"
            >
              <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-4">
                <Upload className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-600 dark:text-slate-300 font-medium">点击或拖拽上传图片</p>
              <p className="text-sm text-slate-400 mt-1">支持 JPG, PNG, WebP 格式</p>
            </div>
          ) : (
            <div className="relative aspect-square rounded-xl overflow-hidden">
              <img
                src={queryImage}
                alt="Query"
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => {
                  setQueryImage(null);
                  setQueryFile(null);
                  setResults([]);
                }}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/70 transition-colors"
              >
                ×
              </button>
            </div>
          )}

          <div className="mt-6 space-y-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                <Sliders className="w-4 h-4" />
                返回数量: {topK}
              </label>
              <input
                type="range"
                min="1"
                max="50"
                value={topK}
                onChange={(e) => setTopK(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full appearance-none cursor-pointer"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                <Sliders className="w-4 h-4" />
                相似度阈值: {(threshold * 100).toFixed(0)}%
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
                className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full appearance-none cursor-pointer"
              />
            </div>

            <button
              onClick={handleSearch}
              disabled={isSearching || (!queryFile && !searchParams.get('imageId'))}
              className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-xl hover:shadow-lg hover:shadow-primary-500/30 transition-all duration-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSearching ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  检索中...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  开始检索
                </>
              )}
            </button>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white">
              检索结果
              {results.length > 0 && (
                <span className="ml-2 text-sm font-normal text-slate-500">
                  找到 {results.length} 张相似图片 ({duration}ms)
                </span>
              )}
            </h3>
          </div>

          {results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-4">
                <Search className="w-10 h-10" />
              </div>
              <p className="text-lg font-medium">上传图片开始检索</p>
              <p className="text-sm mt-1">在图库中查找相似图片</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto scrollbar-thin pr-2">
              {results.map((result, index) => (
                <div
                  key={result.image.id}
                  className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors animate-slide-up"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                    <img
                      src={`https://picsum.photos/seed/${result.image.id}/128/128`}
                      alt={result.image.originalName}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-1 left-1 w-5 h-5 rounded-full bg-primary-500 text-white text-xs font-bold flex items-center justify-center">
                      {index + 1}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 dark:text-white truncate">
                      {result.image.originalName}
                    </p>
                    <p className="text-sm text-slate-500">
                      {(result.image.fileSize / 1024 / 1024).toFixed(2)} MB
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            result.similarity >= 0.9
                              ? 'bg-green-500'
                              : result.similarity >= 0.7
                              ? 'bg-blue-500'
                              : result.similarity >= 0.5
                              ? 'bg-yellow-500'
                              : 'bg-red-500'
                          }`}
                          style={{ width: getSimilarityWidth(result.similarity) }}
                        />
                      </div>
                      <span className={`text-sm font-bold ${getSimilarityColor(result.similarity)}`}>
                        {(result.similarity * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {results.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-6">结果预览</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {results.slice(0, 12).map((result, index) => (
              <div
                key={result.image.id}
                className="group relative aspect-square rounded-xl overflow-hidden animate-fade-in"
                style={{ animationDelay: `${index * 30}ms` }}
              >
                <img
                  src={`https://picsum.photos/seed/${result.image.id}/300/300`}
                  alt={result.image.originalName}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-2 left-2 right-2">
                  <div className="flex items-center justify-between">
                    <span className="text-white text-xs font-medium">#{index + 1}</span>
                    <span className={`text-xs font-bold ${getSimilarityColor(result.similarity)}`}>
                      {(result.similarity * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
