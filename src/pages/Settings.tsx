import { useState, useEffect } from 'react';
import { Database, Layers, Sliders, RefreshCw, Save, Check } from 'lucide-react';
import { modelsApi, searchApi } from '@/services/api';
import type { ModelInfo } from '../../shared/types';

export default function Settings() {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [similarities, setSimilarities] = useState<string[]>([]);
  const [indexTypes, setIndexTypes] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState('hnsw');
  const [selectedSimilarity, setSelectedSimilarity] = useState('cosine');
  const [dimension, setDimension] = useState(512);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const [modelsData, similaritiesData, indexTypesData] = await Promise.all([
        modelsApi.listFeatureExtractors(),
        modelsApi.listSimilarities(),
        modelsApi.listIndexTypes(),
      ]);
      setModels(modelsData);
      setSimilarities(similaritiesData);
      setIndexTypes(indexTypesData);
    } catch (error) {
      console.error('Failed to load config:', error);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await searchApi.rebuildIndex();
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error) {
      console.error('Failed to save config:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
            <Database className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white">向量索引配置</h3>
            <p className="text-sm text-slate-500">配置向量检索引擎参数</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              索引类型
            </label>
            <select
              value={selectedIndex}
              onChange={(e) => setSelectedIndex(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {indexTypes.map(type => (
                <option key={type} value={type}>
                  {type === 'brute-force' ? '暴力检索 (精确)' :
                   type === 'hnsw' ? 'HNSW (近似, 快速)' : type}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-500">
              {selectedIndex === 'hnsw' && 'HNSW索引在大规模数据集上提供快速近似检索'}
              {selectedIndex === 'brute-force' && '暴力检索提供100%精确结果，但速度较慢'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              相似度算法
            </label>
            <select
              value={selectedSimilarity}
              onChange={(e) => setSelectedSimilarity(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {similarities.map(sim => (
                <option key={sim} value={sim}>
                  {sim === 'cosine' ? '余弦相似度' :
                   sim === 'inner-product' ? '内积' :
                   sim === 'euclidean' ? '欧氏距离' : sim}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-slate-500">
              {selectedSimilarity === 'cosine' && '余弦相似度适合比较向量方向差异'}
              {selectedSimilarity === 'inner-product' && '内积适合已归一化的向量'}
              {selectedSimilarity === 'euclidean' && '欧氏距离计算绝对距离'}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              向量维度
            </label>
            <input
              type="number"
              value={dimension}
              onChange={(e) => setDimension(parseInt(e.target.value))}
              className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <p className="mt-2 text-xs text-slate-500">
              特征向量的维度，取决于使用的特征模型
            </p>
          </div>

          {selectedIndex === 'hnsw' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  M (每层最大连接数)
                </label>
                <input
                  type="number"
                  defaultValue={16}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  efConstruction (构建精度)
                </label>
                <input
                  type="number"
                  defaultValue={200}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  efSearch (检索精度)
                </label>
                <input
                  type="number"
                  defaultValue={50}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-xl hover:shadow-lg hover:shadow-primary-500/30 transition-all duration-300 font-medium disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                重建索引中...
              </>
            ) : saved ? (
              <>
                <Check className="w-5 h-5" />
                已保存
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                保存并重建索引
              </>
            )}
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-secondary-500 to-teal-500 flex items-center justify-center">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white">特征模型</h3>
            <p className="text-sm text-slate-500">已注册的特征提取模型</p>
          </div>
        </div>

        <div className="space-y-3">
          {models.map((model, index) => (
            <div
              key={model.modelId}
              className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl flex items-center justify-between animate-fade-in"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-100 to-secondary-100 dark:from-primary-900/30 dark:to-secondary-900/30 flex items-center justify-center">
                  <Database className="w-6 h-6 text-primary-500" />
                </div>
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">{model.modelName}</p>
                  <p className="text-sm text-slate-500">
                    {model.modelId} · v{model.version}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-primary-500">{model.dimension} 维</p>
                <p className="text-xs text-slate-500">
                  输入: {model.inputShape.join(' × ')}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center">
            <Sliders className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white">系统信息</h3>
            <p className="text-sm text-slate-500">运行环境与版本信息</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
            <p className="text-xs text-slate-500 mb-1">版本</p>
            <p className="font-bold text-slate-800 dark:text-white">1.0.0</p>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
            <p className="text-xs text-slate-500 mb-1">Node.js</p>
            <p className="font-bold text-slate-800 dark:text-white">20.x</p>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
            <p className="text-xs text-slate-500 mb-1">React</p>
            <p className="font-bold text-slate-800 dark:text-white">18.x</p>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
            <p className="text-xs text-slate-500 mb-1">运行环境</p>
            <p className="font-bold text-slate-800 dark:text-white">开发模式</p>
          </div>
        </div>
      </div>
    </div>
  );
}
