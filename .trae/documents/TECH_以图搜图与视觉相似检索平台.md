## 1. 整体架构设计

### 1.1 系统分层架构

```mermaid
graph TB
    subgraph "表现层 (Presentation)"
        A1["Web前端 (React)"]
        A2["管理后台"]
        A3["API Gateway"]
    end

    subgraph "业务编排层 (Orchestration)"
        B1["搜索编排服务"]
        B2["入库编排服务"]
        B3["去重编排服务"]
    end

    subgraph "核心服务层 (Core Services)"
        C1["图库管理服务"]
        C2["特征提取服务"]
        C3["向量检索服务"]
        C4["标签服务"]
        C5["聚类服务"]
    end

    subgraph "数据存储层 (Data Storage)"
        D1["对象存储<br/>(图片文件)"]
        D2["关系型数据库<br/>(元数据/标签)"]
        D3["向量数据库<br/>(特征向量)"]
        D4["缓存层<br/>(Redis)"]
    end

    subgraph "可插拔模型层 (Models)"
        E1["Embedding模型A"]
        E2["Embedding模型B"]
        E3["标签模型"]
        E4["pHash计算"]
    end

    A1 --> B1
    A1 --> B2
    A1 --> B3
    A3 --> B1
    A3 --> B2
    A3 --> B3

    B1 --> C1
    B1 --> C2
    B1 --> C3
    B2 --> C1
    B2 --> C2
    B3 --> C3
    B3 --> C5

    C1 --> D1
    C1 --> D2
    C2 --> E1
    C2 --> E2
    C2 --> E4
    C3 --> D3
    C4 --> D2
    C4 --> E3
    C5 --> D3
```

## 2. 模块拆分说明

### 2.1 模块职责划分

| 模块 | 核心职责 | 关键技术 |
|------|----------|----------|
| **图库管理模块** | 图片CRUD、分类管理、元数据管理、批量操作、缩略图生成 | 图片处理、事务管理 |
| **特征提取模块** | 视觉Embedding提取、pHash计算、模型注册与管理、提取任务调度 | 模型抽象工厂、异步任务 |
| **向量索引模块** | 向量索引构建、相似度计算、Top-K检索、阈值过滤 | 向量数据库、ANN算法 |
| **以图搜图编排模块** | 检索流程编排、区域裁剪、结果排序、可解释性处理 | 流程引擎、结果聚合 |
| **去重聚类模块** | 近重复检测、相似聚类、DBSCAN/HDBSCAN、重复组管理 | 聚类算法、图算法 |
| **标签模块** | 自动标签生成、人工标签管理、标签过滤、标签分组 | 多标签分类、过滤引擎 |
| **API接口模块** | RESTful API、批量任务API、Webhook、SDK | OpenAPI、限流熔断 |

### 2.2 目录结构组织

```
src/
├── apps/                          # 应用入口
│   ├── web/                       # Web前端应用
│   │   ├── pages/                 # 页面组件
│   │   ├── components/            # 通用组件
│   │   ├── hooks/                 # React Hooks
│   │   ├── services/              # API调用封装
│   │   └── store/                 # 状态管理
│   └── api/                       # API服务应用
│       ├── controllers/           # 控制器层
│       ├── middleware/            # 中间件
│       └── routes/                # 路由定义
├── modules/                       # 核心业务模块
│   ├── gallery/                   # 图库管理模块
│   │   ├── domain/                # 领域模型
│   │   ├── application/           # 应用服务
│   │   ├── infrastructure/        # 基础设施
│   │   └── interfaces/            # 接口定义
│   ├── feature/                   # 特征提取模块
│   │   ├── domain/
│   │   │   ├── models/            # 特征模型接口
│   │   │   └── services/          # 特征提取服务
│   │   ├── application/
│   │   ├── infrastructure/
│   │   │   └── extractors/        # 具体提取器实现
│   │   └── interfaces/
│   ├── vector/                    # 向量检索模块
│   │   ├── domain/
│   │   │   ├── indexes/           # 索引接口定义
│   │   │   └── similarities/      # 相似度接口定义
│   │   ├── application/
│   │   ├── infrastructure/
│   │   │   ├── indexes/           # 具体索引实现
│   │   │   │   ├── brute-force.ts    # 暴力检索
│   │   │   │   └── hnsw.ts           # HNSW近似索引
│   │   │   └── similarities/      # 具体相似度实现
│   │   │       ├── cosine.ts         # 余弦相似度
│   │   │       └── inner-product.ts  # 内积相似度
│   │   └── interfaces/
│   ├── search/                    # 以图搜图编排模块
│   │   ├── domain/
│   │   ├── application/
│   │   └── interfaces/
│   ├── deduplication/             # 去重聚类模块
│   │   ├── domain/
│   │   ├── application/
│   │   └── interfaces/
│   └── tagging/                   # 标签模块
│       ├── domain/
│       ├── application/
│       └── interfaces/
├── shared/                        # 共享内核
│   ├── kernel/                    # 核心抽象
│   │   ├── ports/                 # 端口(接口)定义
│   │   └── adapters/              # 适配器基类
│   ├── infrastructure/            # 通用基础设施
│   │   ├── database/              # 数据库
│   │   ├── storage/               # 对象存储
│   │   └── cache/                 # 缓存
│   └── utils/                     # 工具函数
└── config/                        # 配置
    ├── models.config.ts           # 模型配置
    └── indexes.config.ts          # 索引配置
```

## 3. 技术选型说明

### 3.1 前端技术栈

- **框架**: React 18 + TypeScript
- **构建工具**: Vite 5
- **样式方案**: Tailwind CSS 3 + CSS Modules
- **状态管理**: Zustand
- **路由**: React Router 6
- **UI组件库**: Ant Design 5 (按需定制)
- **图表**: ECharts 5
- **图片处理**: Canvas API + Cropper.js

### 3.2 后端技术栈

- **运行时**: Node.js 20 + Express
- **语言**: TypeScript
- **ORM**: Prisma
- **向量数据库**:
  - 开发环境: 纯内存实现 (便于演示)
  - 生产环境: Milvus / Qdrant / Weaviate
- **关系型数据库**: PostgreSQL
- **对象存储**: MinIO (本地) / S3 (生产)
- **缓存**: Redis
- **任务队列**: BullMQ

### 3.3 核心依赖

```json
{
  "dependencies": {
    "@prisma/client": "^5.0",
    "express": "^4.18",
    "redis": "^4.6",
    "bullmq": "^4.0",
    "minio": "^7.1",
    "sharp": "^0.32",
    "uuid": "^9.0"
  }
}
```

## 4. 向量索引与检索设计

### 4.1 索引结构对比与取舍

| 索引类型 | 算法 | 时间复杂度 | 空间复杂度 | 精度 | 适用场景 |
|----------|------|------------|------------|------|----------|
| **暴力检索** | 线性扫描 | O(N) | O(N*d) | 100%精确 | 小数据集(<10万)、需要精确结果 |
| **HNSW** | 层次化导航小世界 | O(log N) | O(N*M) | 近似可调 | 中大型数据集、追求查询速度 |
| **IVF-Flat** | 倒排文件 | O(k + Nprobe) | O(N*d + k*d) | 近似可调 | 大规模数据集、内存充足 |

**推荐策略**:
- 默认使用 **HNSW** 作为主索引，平衡速度与精度
- 提供 **暴力检索** 作为可选项，用于小数据集或需要100%召回的场景
- 索引参数可配置化: efConstruction, M, efSearch

### 4.2 相似度计算方式

| 相似度 | 公式 | 适用场景 | 范围 |
|--------|------|----------|------|
| **余弦相似度** | cosθ = A·B / (|A||B|) | 向量归一化后、关注方向差异 | [-1, 1] |
| **内积 (点积)** | A·B = ΣA_i*B_i | 向量已归一化、关注幅度 | [-∞, +∞] |
| **欧氏距离** | ||A-B||₂ | 关注绝对距离 | [0, +∞] |
| **汉明距离** (pHash) | popcount(A XOR B) | 感知哈希、指纹匹配 | [0, d] |

**双路检索策略**:
1. 粗召回: 使用 pHash 汉明距离快速过滤 (阈值 ≤ 10)
2. 精排序: 使用 Embedding 余弦相似度精确排序

### 4.3 扩展点设计

#### 4.3.1 新增相似度算法扩展点

```typescript
// 接口定义 (modules/vector/domain/similarities/ISimilarity.ts)
export interface ISimilarity {
  name: string;
  compute(a: number[], b: number[]): number;
  normalize?(score: number): number;
  isBetter(a: number, b: number): boolean;
}

// 扩展实现示例 (新增Pearson相关系数)
// modules/vector/infrastructure/similarities/pearson.ts
export class PearsonSimilarity implements ISimilarity {
  name = 'pearson';
  
  compute(a: number[], b: number[]): number {
    const n = a.length;
    const meanA = a.reduce((s, x) => s + x, 0) / n;
    const meanB = b.reduce((s, x) => s + x, 0) / n;
    let num = 0, denA = 0, denB = 0;
    for (let i = 0; i < n; i++) {
      const diffA = a[i] - meanA;
      const diffB = b[i] - meanB;
      num += diffA * diffB;
      denA += diffA * diffA;
      denB += diffB * diffB;
    }
    return num / Math.sqrt(denA * denB);
  }
  
  normalize(score: number): number {
    return (score + 1) / 2;
  }
  
  isBetter(a: number, b: number): boolean {
    return a > b;
  }
}

// 注册方式 (config/indexes.config.ts)
export const similarityConfig = {
  providers: [
    { name: 'cosine', implementation: CosineSimilarity },
    { name: 'inner-product', implementation: InnerProductSimilarity },
    { name: 'pearson', implementation: PearsonSimilarity }, // 新增注册
  ],
  default: 'cosine'
};
```

#### 4.3.2 新增索引算法扩展点

```typescript
// 接口定义 (modules/vector/domain/indexes/IVectorIndex.ts)
export interface IVectorIndex {
  name: string;
  dimension: number;
  
  build(vectors: VectorItem[]): Promise<void>;
  add(item: VectorItem): Promise<void>;
  addBatch(items: VectorItem[]): Promise<void>;
  
  search(
    query: number[],
    topK: number,
    threshold?: number
  ): Promise<SearchResult[]>;
  
  delete(id: string): Promise<void>;
  save(path: string): Promise<void>;
  load(path: string): Promise<void>;
}

// 扩展实现示例 (新增Annoy索引)
// modules/vector/infrastructure/indexes/annoy.ts
export class AnnoyIndex implements IVectorIndex {
  name = 'annoy';
  dimension: number;
  private index: any;
  
  constructor(dimension: number, options: AnnoyOptions) {
    this.dimension = dimension;
    // 初始化Annoy索引
  }
  
  async build(vectors: VectorItem[]): Promise<void> {
    // 构建索引实现
  }
  
  async search(query: number[], topK: number, threshold?: number): Promise<SearchResult[]> {
    // 检索实现
  }
  // ... 其他方法实现
}
```

## 5. 特征提取接口设计

### 5.1 可替换模型架构

```typescript
// 核心接口 (modules/feature/domain/models/IFeatureExtractor.ts)
export interface IFeatureExtractor {
  readonly modelId: string;
  readonly modelName: string;
  readonly version: string;
  readonly dimension: number;
  readonly inputShape: number[];
  
  extract(image: ImageInput): Promise<FeatureVector>;
  extractBatch(images: ImageInput[]): Promise<FeatureVector[]>;
  preprocess(image: ImageInput): Promise<ProcessedImage>;
}

// 感知哈希接口 (modules/feature/domain/models/IPerceptualHash.ts)
export interface IPerceptualHash {
  readonly algorithm: string;
  readonly hashSize: number;
  
  compute(image: ImageInput): Promise<string>;
  distance(hash1: string, hash2: string): number;
}

// 模型工厂 (modules/feature/domain/services/FeatureExtractorFactory.ts)
@Injectable()
export class FeatureExtractorFactory {
  private extractors = new Map<string, IFeatureExtractor>();
  
  register(extractor: IFeatureExtractor): void {
    this.extractors.set(extractor.modelId, extractor);
  }
  
  get(modelId: string): IFeatureExtractor {
    const extractor = this.extractors.get(modelId);
    if (!extractor) {
      throw new Error(`Feature extractor ${modelId} not found`);
    }
    return extractor;
  }
  
  list(): IFeatureExtractor[] {
    return Array.from(this.extractors.values());
  }
}
```

### 5.2 Stub模型实现示例

```typescript
// modules/feature/infrastructure/extractors/StubResnetExtractor.ts
@Injectable()
export class StubResnetExtractor implements IFeatureExtractor {
  readonly modelId = 'stub-resnet50';
  readonly modelName = 'Stub ResNet50';
  readonly version = '1.0.0';
  readonly dimension = 2048;
  readonly inputShape = [224, 224, 3];
  
  async extract(image: ImageInput): Promise<FeatureVector> {
    // Stub实现: 生成随机特征向量用于演示
    await this.simulateLatency(50);
    const vector = new Array(this.dimension)
      .fill(0)
      .map(() => (Math.random() * 2 - 1));
    
    // 归一化
    const norm = Math.sqrt(vector.reduce((s, x) => s + x * x, 0));
    return {
      modelId: this.modelId,
      vector: vector.map(x => x / norm),
      timestamp: Date.now()
    };
  }
  
  async extractBatch(images: ImageInput[]): Promise<FeatureVector[]> {
    return Promise.all(images.map(img => this.extract(img)));
  }
  
  private async simulateLatency(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

## 6. 路由定义

| 路由 | 页面/接口 | 说明 |
|------|-----------|------|
| `/` | 仪表盘 | 首页概览 |
| `/gallery` | 图库列表 | 浏览所有图片 |
| `/gallery/upload` | 图片上传 | 单张/批量上传 |
| `/gallery/categories` | 分类管理 | 图库分类管理 |
| `/search` | 以图搜图 | 图像检索页面 |
| `/deduplication` | 去重中心 | 重复检测与聚类 |
| `/tags` | 标签管理 | 标签列表与管理 |
| `/features` | 特征管理 | 特征提取任务 |
| `/settings` | 系统设置 | 模型与索引配置 |
| `/api/docs` | API文档 | OpenAPI文档 |

## 7. API接口定义

### 7.1 检索接口

```typescript
// 请求
interface SearchByImageRequest {
  image: File;               // 上传的图片文件
  region?: {                 // 可选: 框选区域
    x: number;
    y: number;
    width: number;
    height: number;
  };
  topK: number;              // 返回数量
  threshold?: number;        // 相似度阈值
  categoryId?: string;       // 限定分类
  modelId?: string;          // 指定特征模型
}

// 响应
interface SearchResponse {
  queryId: string;
  total: number;
  results: Array<{
    imageId: string;
    thumbnail: string;
    similarity: number;
    metadata: ImageMetadata;
    hitRegion?: {            // 命中区域(占位)
      x: number;
      y: number;
      width: number;
      height: number;
    };
  }>;
  duration: number;
}
```

### 7.2 批量去重接口

```typescript
interface DeduplicationTaskRequest {
  name: string;
  categoryIds?: string[];
  similarityThreshold: number;      // 0.0 - 1.0
  minClusterSize?: number;          // 最小簇大小
  algorithm: 'pairwise' | 'clustering';
}

interface DeduplicationTaskResponse {
  taskId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  duplicateGroups: Array<{
    groupId: string;
    size: number;
    representative: string;
    avgSimilarity: number;
    images: string[];
  }>;
}
```

## 8. 数据模型设计

### 8.1 ER图

```mermaid
erDiagram
    IMAGE {
        string id PK
        string original_name
        string storage_path
        string thumbnail_path
        int width
        int height
        long file_size
        string mime_type
        string category_id FK
        datetime created_at
        datetime updated_at
    }
    
    CATEGORY {
        string id PK
        string name
        string parent_id FK
        string path
        int image_count
        datetime created_at
    }
    
    FEATURE {
        string id PK
        string image_id FK
        string model_id
        vector embedding
        string phash
        datetime extracted_at
    }
    
    TAG {
        string id PK
        string name
        string group
        boolean auto_generated
        int usage_count
    }
    
    IMAGE_TAG {
        string image_id FK
        string tag_id FK
        float confidence
    }
    
    DEDUP_GROUP {
        string id PK
        string representative_id FK
        float avg_similarity
        int size
        datetime detected_at
    }
    
    DEDUP_GROUP_IMAGE {
        string group_id FK
        string image_id FK
        float similarity
    }
    
    CATEGORY ||--o{ IMAGE : contains
    IMAGE ||--o{ FEATURE : has
    IMAGE }o--o{ TAG : tagged
    IMAGE ||--o{ DEDUP_GROUP_IMAGE : in
    DEDUP_GROUP ||--o{ DEDUP_GROUP_IMAGE : contains
```

### 8.2 向量索引数据结构

```typescript
interface VectorItem {
  id: string;
  vector: number[];
  metadata?: Record<string, any>;
}

interface SearchResult {
  id: string;
  score: number;
  metadata?: Record<string, any>;
}

interface HNSWIndexOptions {
  M: number;           // 每层最大连接数
  efConstruction: number;  // 构建时的ef参数
  efSearch: number;    // 检索时的ef参数
  distance: 'cosine' | 'l2' | 'ip';
}
```

## 9. 关键技术决策

### 9.1 架构决策记录

| ID | 决策 | 理由 | 替代方案 | 影响 |
|----|------|------|----------|------|
| ADR-001 | 采用模块化单体架构 | 初期便于开发部署，后期可拆分为微服务 | 微服务架构 | 开发效率高，可演进 |
| ADR-002 | 特征模型接口抽象化 | 支持模型热插拔，便于未来替换 | 硬编码特定模型 | 增加开发复杂度，提升扩展性 |
| ADR-003 | 默认HNSW索引 | 平衡查询速度与精度，适合大多数场景 | IVF-Flat / 暴力检索 | 中大型数据集性能最优 |
| ADR-004 | 双路检索策略 | pHash粗召回 + Embedding精排序 | 单一Embedding检索 | 提升检索效率 |
| ADR-005 | 纯内存向量索引(开发期) | 无需额外依赖，便于演示和开发 | Milvus / Qdrant | 生产环境需替换 |
