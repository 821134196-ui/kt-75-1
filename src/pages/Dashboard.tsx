import { useEffect, useState } from 'react';
import { Image, Database, Search, HardDrive, Activity } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import StatCard from '@/components/StatCard';
import { galleryApi } from '@/services/api';
import { useAppStore } from '@/store/appStore';

const mockChartData = [
  { name: '周一', searches: 120, uploads: 45 },
  { name: '周二', searches: 180, uploads: 62 },
  { name: '周三', searches: 150, uploads: 38 },
  { name: '周四', searches: 220, uploads: 89 },
  { name: '周五', searches: 280, uploads: 120 },
  { name: '周六', searches: 190, uploads: 75 },
  { name: '周日', searches: 160, uploads: 56 },
];

export default function Dashboard() {
  const { stats, setStats, isLoading, setIsLoading } = useAppStore();
  const [chartData] = useState(mockChartData);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    setIsLoading(true);
    try {
      const data = await galleryApi.getStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="图片总数"
          value={stats.totalImages}
          icon={Image}
          trend={{ value: 12.5, isPositive: true }}
          color="blue"
        />
        <StatCard
          title="已索引特征"
          value={stats.indexedCount}
          icon={Database}
          trend={{ value: 8.3, isPositive: true }}
          color="cyan"
        />
        <StatCard
          title="本周检索"
          value="1,300"
          icon={Search}
          trend={{ value: 15.2, isPositive: true }}
          color="purple"
        />
        <StatCard
          title="存储空间"
          value={formatSize(stats.totalSize)}
          icon={HardDrive}
          trend={{ value: 5.1, isPositive: false }}
          color="orange"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white">检索与上传趋势</h3>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary-500" />
                <span className="text-sm text-slate-500">检索量</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-secondary-500" />
                <span className="text-sm text-slate-500">上传量</span>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorSearches" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#165DFF" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#165DFF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorUploads" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0FC6C2" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0FC6C2" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} />
              <YAxis stroke="#9CA3AF" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
                }}
              />
              <Area type="monotone" dataKey="searches" stroke="#165DFF" fillOpacity={1} fill="url(#colorSearches)" strokeWidth={2} />
              <Area type="monotone" dataKey="uploads" stroke="#0FC6C2" fillOpacity={1} fill="url(#colorUploads)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-6">系统状态</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <Activity className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="font-medium text-slate-700 dark:text-slate-200">向量索引</p>
                  <p className="text-xs text-slate-500">HNSW / 512维</p>
                </div>
              </div>
              <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400 rounded-full">
                运行中
              </span>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <Database className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="font-medium text-slate-700 dark:text-slate-200">特征模型</p>
                  <p className="text-xs text-slate-500">Stub ResNet50</p>
                </div>
              </div>
              <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400 rounded-full">
                已加载
              </span>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                  <Search className="w-5 h-5 text-purple-500" />
                </div>
                <div>
                  <p className="font-medium text-slate-700 dark:text-slate-200">检索性能</p>
                  <p className="text-xs text-slate-500">平均响应时间</p>
                </div>
              </div>
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                ~50ms
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-6">快速操作</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button className="flex flex-col items-center gap-3 p-6 rounded-xl bg-gradient-to-br from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 hover:shadow-lg transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Image className="w-6 h-6 text-white" />
            </div>
            <span className="font-medium text-slate-700 dark:text-slate-200">上传图片</span>
          </button>
          <button className="flex flex-col items-center gap-3 p-6 rounded-xl bg-gradient-to-br from-secondary-50 to-secondary-100 dark:from-secondary-900/20 dark:to-secondary-800/20 hover:shadow-lg transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-secondary-500 to-teal-500 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Search className="w-6 h-6 text-white" />
            </div>
            <span className="font-medium text-slate-700 dark:text-slate-200">以图搜图</span>
          </button>
          <button className="flex flex-col items-center gap-3 p-6 rounded-xl bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 hover:shadow-lg transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Database className="w-6 h-6 text-white" />
            </div>
            <span className="font-medium text-slate-700 dark:text-slate-200">重建索引</span>
          </button>
          <button className="flex flex-col items-center gap-3 p-6 rounded-xl bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 hover:shadow-lg transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <span className="font-medium text-slate-700 dark:text-slate-200">去重检测</span>
          </button>
        </div>
      </div>
    </div>
  );
}
