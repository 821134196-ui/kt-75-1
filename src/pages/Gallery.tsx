import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, Filter, Grid, List, Search } from 'lucide-react';
import ImageGrid from '@/components/ImageGrid';
import { galleryApi } from '@/services/api';
import { useAppStore } from '@/store/appStore';
import type { ImageItem } from '../../shared/types';

export default function Gallery() {
  const navigate = useNavigate();
  const { images, setImages, categories, setCategories, setIsLoading } = useAppStore();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [imagesData, categoriesData] = await Promise.all([
        galleryApi.listImages(),
        galleryApi.listCategories(),
      ]);
      setImages(imagesData.images);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Failed to load gallery:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('确定要删除这张图片吗？')) {
      try {
        await galleryApi.deleteImage(id);
        setImages(images.filter(img => img.id !== id));
      } catch (error) {
        console.error('Failed to delete image:', error);
      }
    }
  };

  const handleSearchSimilar = (id: string) => {
    navigate(`/search?imageId=${id}`);
  };

  const filteredImages = images.filter(img => {
    if (searchQuery && !img.originalName.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (selectedCategory && img.categoryId !== selectedCategory) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="搜索图片..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2.5 w-64 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            />
          </div>

          <select
            value={selectedCategory || ''}
            onChange={(e) => setSelectedCategory(e.target.value || null)}
            className="px-4 py-2.5 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 appearance-none pr-10"
          >
            <option value="">全部分类</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-white dark:bg-slate-700 rounded-xl p-1 border border-slate-200 dark:border-slate-600">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-primary-500 text-white'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-600'
              }`}
            >
              <Grid className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-primary-500 text-white'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-600'
              }`}
            >
              <List className="w-5 h-5" />
            </button>
          </div>

          <button
            onClick={() => navigate('/upload')}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-xl hover:shadow-lg hover:shadow-primary-500/30 transition-all duration-300 font-medium"
          >
            <Upload className="w-5 h-5" />
            上传图片
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white">
            图片列表
            <span className="ml-2 text-sm font-normal text-slate-500">
              ({filteredImages.length} 张)
            </span>
          </h3>
        </div>

        <ImageGrid
          images={filteredImages}
          onDelete={handleDelete}
          onSearchSimilar={handleSearchSimilar}
        />
      </div>
    </div>
  );
}
