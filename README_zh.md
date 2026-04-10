# 英国温室气体排放仪表板

用于可视化英国1990年至2023年国家温室气体清单数据的交互式仪表板。

## 数据来源

仪表板分析"GBR-CRT-2025-V1.0-20250522-155409_awaiting submission"文件夹中的数据，该文件夹包含34个Excel文件（每年一个），遵循联合国气候变化框架公约（UNFCCC）规定的通用报告表（CRT）格式。

## 快速开始

```bash
# 安装依赖
npm install

# 预处理Excel数据（数据更新时运行一次）
npm run preprocess

# 启动开发服务器
npm run dev
```

在浏览器中打开 http://localhost:5173。

## 可用命令

| 命令 | 描述 |
|------|------|
| `npm run dev` | 启动 Vite 开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm run preview` | 预览生产版本 |
| `npm run preprocess` | 重新处理Excel文件为JSON |

## 仪表板功能

- **汇总卡片** - 显示2023年Total GHG、CO2、CH4、N2O和F-Gases总量及与1990年基线的百分比变化
- **趋势图** - 多线时间序列，显示1990-2023年排放趋势，支持缩放
- **部门分布** - 圆环图，显示2023年各部门（能源、工业过程和产品使用、农业、土地利用和林业、废弃物）排放分布
- **气体对比** - 分组柱状图，对比1990年与2023年各气体类型排放量

## 项目结构

```
├── GBR-CRT-2025-V1.0-20250522-155409_awaiting submission/
│   └── *.xlsx              # 源Excel文件（34年）
├── public/
│   └── emissions-data.json  # 预处理数据缓存
├── scripts/
│   └── preprocess-data.js  # Excel → JSON 转换器
├── src/
│   ├── App.vue              # 主仪表板布局
│   ├── components/          # Vue 组件
│   │   ├── DashboardLayout.vue
│   │   ├── SummaryCards.vue
│   │   ├── TrendLineChart.vue
│   │   ├── SectorPieChart.vue
│   │   └── GasComparisonBar.vue
│   ├── composables/
│   │   └── useEmissionsData.js
│   └── utils/
│       └── dataAggregator.js
├── index.html
├── vite.config.js
└── package.json
```

## 技术栈

- Vue 3（组合式API）
- Vite
- ECharts
- xlsx（用于Excel解析）

## 数据结构

预处理后的`emissions-data.json`包含：

```json
{
  "years": [1990, 1991, ...2023],
  "data": [
    {
      "year": 1990,
      "total": { "co2": 605342, "ch4": 5312, "totalGhg": 813025, ... },
      "energy": { "totalGhg": 601522, ... },
      "ippu": { "totalGhg": 80149, ... },
      "agriculture": { ... },
      "lulucf": { ... },
      "waste": { ... }
    },
    ...
  ]
}
```

## 更新数据

当添加新Excel文件或数据更改时：

1. 确保文件在数据文件夹中，命名格式为`GBR-CRT-2025-V1.0-[年份]-20250522-155409_awaiting submission.xlsx`
2. 运行`npm run preprocess`重新生成`public/emissions-data.json`
3. 如果开发服务器正在运行，请重启
