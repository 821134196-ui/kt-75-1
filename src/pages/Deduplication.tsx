import { useEffect, useState } from 'react';
import { Play, Trash2, Clock, CheckCircle, AlertCircle, Loader2, Image } from 'lucide-react';
import { deduplicationApi, galleryApi } from '@/services/api';
import { useAppStore } from '@/store/appStore';
import type { DeduplicationTask } from '../../shared/types';

export default function Deduplication() {
  const { deduplicationTasks, setDeduplicationTasks, setIsLoading } = useAppStore();
  const [isCreating, setIsCreating] = useState(false);
  const [similarityThreshold, setSimilarityThreshold] = useState(0.9);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    setIsLoading(true);
    try {
      const tasks = await deduplicationApi.listTasks();
      setDeduplicationTasks(tasks);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const createTask = async () => {
    setIsCreating(true);
    try {
      const task = await deduplicationApi.createTask({
        name: `去重任务 - ${new Date().toLocaleString()}`,
        similarityThreshold,
      });
      setDeduplicationTasks([task, ...deduplicationTasks]);

      const interval = setInterval(async () => {
        const updated = await deduplicationApi.getTask(task.id);
        if (updated) {
          setDeduplicationTasks(prev =>
            prev.map(t => t.id === task.id ? updated : t)
          );
          if (updated.status === 'completed' || updated.status === 'failed') {
            clearInterval(interval);
          }
        }
      }, 1000);
    } catch (error) {
      console.error('Failed to create task:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const deleteTask = async (id: string) => {
    if (confirm('确定要删除这个任务吗？')) {
      try {
        await deduplicationApi.deleteTask(id);
        setDeduplicationTasks(deduplicationTasks.filter(t => t.id !== id));
        if (selectedTask === id) setSelectedTask(null);
      } catch (error) {
        console.error('Failed to delete task:', error);
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-500 bg-green-100 dark:bg-green-900/30';
      case 'processing': return 'text-blue-500 bg-blue-100 dark:bg-blue-900/30';
      case 'failed': return 'text-red-500 bg-red-100 dark:bg-red-900/30';
      default: return 'text-slate-500 bg-slate-100 dark:bg-slate-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4" />;
      case 'processing': return <Loader2 className="w-4 h-4 animate-spin" />;
      case 'failed': return <AlertCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const selectedTaskData = deduplicationTasks.find(t => t.id === selectedTask);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
        <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-2">创建去重任务</h3>
            <p className="text-slate-500 text-sm">检测图库中的重复和相似图片</p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-600 dark:text-slate-300">相似度阈值:</span>
              <input
                type="range"
                min="0.5"
                max="1"
                step="0.05"
                value={similarityThreshold}
                onChange={(e) => setSimilarityThreshold(parseFloat(e.target.value))}
                className="w-32 h-2 bg-slate-200 dark:bg-slate-700 rounded-full appearance-none cursor-pointer"
              />
              <span className="text-sm font-bold text-primary-500 w-14">
                {(similarityThreshold * 100).toFixed(0)}%
              </span>
            </div>

            <button
              onClick={createTask}
              disabled={isCreating}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-xl hover:shadow-lg hover:shadow-primary-500/30 transition-all duration-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  创建中...
                </>
              ) : (
                <>
                  <Play className="w-5 h-5" />
                  开始检测
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">任务列表</h3>

          {deduplicationTasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-4">
                <Clock className="w-8 h-8" />
              </div>
              <p className="font-medium">暂无任务</p>
              <p className="text-sm mt-1">创建任务开始检测</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto scrollbar-thin pr-2">
              {deduplicationTasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => setSelectedTask(task.id)}
                  className={`p-4 rounded-xl cursor-pointer transition-all duration-200 ${
                    selectedTask === task.id
                      ? 'bg-primary-50 dark:bg-primary-900/20 border-2 border-primary-500'
                      : 'bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 border-2 border-transparent'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800 dark:text-white truncate">
                        {task.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(task.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                      {getStatusIcon(task.status)}
                      {task.status === 'completed' ? '已完成' :
                       task.status === 'processing' ? '处理中' :
                       task.status === 'failed' ? '失败' : '等待中'}
                    </div>
                  </div>

                  {task.status === 'processing' && (
                    <div className="h-1.5 bg-slate-200 dark:bg-slate-600 rounded-full overflow-hidden mt-2">
                      <div
                        className="h-full bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full transition-all"
                        style={{ width: `${task.progress}%` }}
                      />
                    </div>
                  )}

                  {task.status === 'completed' && (
                    <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                      <span>发现 {task.groups.length} 组重复</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-card border border-slate-100 dark:border-slate-700">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white">任务详情</h3>
            {selectedTaskData && (
              <button
                onClick={() => deleteTask(selectedTaskData.id)}
                className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
          </div>

          {!selectedTaskData ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-4">
                <Image className="w-10 h-10" />
              </div>
              <p className="font-medium">选择一个任务查看详情</p>
            </div>
          ) : (
            <div>
              {selectedTaskData.status === 'completed' && selectedTaskData.groups.length > 0 ? (
                <div className="space-y-4 max-h-[500px] overflow-y-auto scrollbar-thin pr-2">
                  {selectedTaskData.groups.map((group, groupIndex) => (
                    <div
                      key={group.id}
                      className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl animate-fade-in"
                      style={{ animationDelay: `${groupIndex * 50}ms` }}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-primary-500 text-white text-sm font-bold flex items-center justify-center">
                            {groupIndex + 1}
                          </span>
                          <div>
                            <p className="font-medium text-slate-800 dark:text-white">
                              重复组 #{groupIndex + 1}
                            </p>
                            <p className="text-xs text-slate-500">
                              {group.size} 张图片 · 平均相似度 {(group.avgSimilarity * 100).toFixed(1)}%
                            </p>
                          </div>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          group.avgSimilarity >= 0.95
                            ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                            : group.avgSimilarity >= 0.85
                            ? 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400'
                            : 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                        }`}>
                          {(group.avgSimilarity * 100).toFixed(1)}%
                        </span>
                      </div>

                      <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                        {group.images.slice(0, 6).map((img, imgIndex) => (
                          <div
                            key={img.imageId}
                            className={`relative aspect-square rounded-lg overflow-hidden ${
                              img.imageId === group.representative ? 'ring-2 ring-primary-500' : ''
                            }`}
                          >
                            <img
                              src={`https://picsum.photos/seed/${img.imageId}/128/128`}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                            {img.imageId === group.representative && (
                              <div className="absolute top-1 left-1 px-1.5 py-0.5 bg-primary-500 text-white text-xs rounded font-bold">
                                主图
                              </div>
                            )}
                            <div className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-black/60 text-white text-xs rounded">
                              {(img.similarity * 100).toFixed(0)}%
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : selectedTaskData.status === 'processing' ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <Loader2 className="w-16 h-16 text-primary-500 animate-spin mb-4" />
                  <p className="text-lg font-medium text-slate-800 dark:text-white">正在检测中...</p>
                  <p className="text-slate-500 mt-1">{selectedTaskData.progress}% 完成</p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                  <CheckCircle className="w-16 h-16 mb-4" />
                  <p className="text-lg font-medium text-slate-800 dark:text-white">检测完成</p>
                  <p className="text-slate-500 mt-1">未发现重复图片</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
