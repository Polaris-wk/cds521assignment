# 智能投资分析仪表板

一个专业的投资交易仪表板，为散户投资者提供统一、直观、由AI驱动的市场分析界面。

## 功能特性

### 🎯 核心功能
- **交互式K线图**: 支持多时间周期切换（1日、1周、1月、3月、1年）
- **投资组合总览**: 实时显示总资产、今日盈亏、持仓市值
- **自选股列表**: 实时价格监控和涨跌幅显示
- **技术指标**: RSI、MACD、成交量等专业指标
- **AI新闻情感分析**: 智能分析财经新闻的市场情感
- **数据驱动洞察**: 基于技术指标和新闻的综合分析建议

### 🎨 设计特色
- **现代深色主题**: 专业投资界面，减少视觉疲劳
- **蓝色数据高光**: 突出重要数据和趋势
- **响应式设计**: 适配不同屏幕尺寸
- **实时数据更新**: 模拟真实市场数据变化
- **风险免责声明**: 符合金融合规要求

### 🔧 技术实现
- **前端技术**: HTML5, CSS3, JavaScript (ES6+)
- **图表库**: Chart.js 数据可视化
- **响应式布局**: CSS Grid 和 Flexbox
- **实时交互**: 原生 JavaScript 事件处理
- **安全设计**: 无敏感数据暴露，仅供演示

## 文件结构

```
cds550AP/
├── index.html          # 主页面文件
├── styles.css          # 样式表文件
├── script.js           # JavaScript 交互逻辑
├── server.js           # Node.js 服务器（可选）
├── open_dashboard.bat  # Windows 打开脚本
└── README.md           # 项目说明文档
```

## API Integration

This dashboard now supports real-time financial data through multiple APIs:

### Supported APIs
1. **Finnhub** (Free tier available)
2. **Yahoo Finance** (Free)
3. **Alpha Vantage** (Free tier available)

### API Configuration

To use real-time data instead of mock data:

1. **Get API Keys:**
   - Finnhub: Sign up at [finnhub.io](https://finnhub.io) for free API key
   - Alpha Vantage: Sign up at [alphavantage.co](https://www.alphavantage.co) for free API key

2. **Update API Keys:**
   ```javascript
   // In api-service.js, update these lines:
   this.apiEndpoints.finnhub.apiKey = 'your-finnhub-api-key';
   this.apiEndpoints.alphaVantage.apiKey = 'your-alphavantage-api-key';
   ```

3. **Features with Real Data:**
   - ✅ Real-time stock quotes
   - ✅ Historical price charts
   - ✅ Financial news with sentiment analysis
   - ✅ Technical indicators (RSI, MACD)
   - ✅ Portfolio value updates
   - ✅ Watchlist price tracking

### Fallback System
- If APIs fail or rate limits are exceeded, the dashboard automatically falls back to realistic mock data
- API status indicator shows current data source (real vs mock)
- All functionality remains available regardless of API status

### Rate Limiting
- Built-in rate limiting prevents API abuse
- 12-second delay between requests to free tier APIs
- 1-minute cache for chart data to reduce API calls

## 界面说明

### 顶部导航
- **市场状态**: 显示市场开放/关闭状态
- **最后更新**: 实时显示数据更新时间

### 主要组件

#### 1. 投资组合总览（左上角）
- 总资产：¥1,234,567
- 今日盈亏：+¥28,450 (+2.36%)
- 持仓市值：¥987,654

#### 2. 自选股列表（右上角）
- 支持点击切换不同股票
- 实时价格和涨跌幅显示
- 包含：AAPL、TSLA、NVDA、MSFT

#### 3. 主K线图（中央）
- 默认显示AAPL股价走势
- 支持时间周期切换
- 交互式图表，支持悬停查看详情

#### 4. 技术指标（左中部）
- **RSI**: 相对强弱指标，当前72.5（超买）
- **MACD**: 移动平均收敛发散，当前+2.34（看涨）
- **成交量**: 当前45.2M（高）

#### 5. AI新闻情感分析（右中部）
- 智能分析财经新闻情感
- 显示新闻标题和情感评分
- 情感标签：积极/消极/中性

#### 6. 数据驱动洞察（底部）
- 基于技术指标和新闻的综合分析
- 提供投资建议和风险提示
- 定期更新洞察内容

### 底部风险提示
- 明确标注投资风险和免责声明
- 提醒用户数据仅供参考
- 强调过往表现不代表未来收益

## 交互功能

### 图表交互
- 点击时间周期按钮切换图表范围
- 鼠标悬停查看具体数值
- 点击自选股切换显示股票

### 实时更新
- 模拟真实市场数据变化
- 每5秒自动更新价格和指标
- 动态更新最后更新时间

### 响应式设计
- 适配桌面、平板、手机等不同设备
- 自动调整布局和字体大小
- 优化触摸交互体验

## 安全与合规

### 数据安全
- 所有数据均为模拟数据，不涉及真实交易
- 无用户个人信息收集
- 无敏感数据传输

### 合规声明
- 明确标注"仅供参考，不构成投资建议"
- 强调"投资有风险，入市需谨慎"
- 提示"AI生成内容可能存在偏差"

### 用户体验
- 避免误导性按钮设计
- 关键操作需要二次确认
- 界面保持冷静、中立

## 技术细节

### 性能优化
- 使用CSS Grid实现高效布局
- 图表使用Canvas渲染，性能优异
- 防抖处理减少不必要的重绘

### 浏览器兼容性
- 支持现代浏览器（Chrome、Firefox、Safari、Edge）
- 使用CSS前缀确保兼容性
- 降级处理旧版浏览器

### 可扩展性
- 模块化代码结构，易于维护
- 清晰的组件划分
- 支持添加新的技术指标和功能

## 未来改进方向

### 功能增强
- [ ] 添加更多技术指标（布林带、KDJ等）
- [ ] 支持多股票对比
- [ ] 添加投资组合回测功能
- [ ] 集成真实市场数据API

### 用户体验
- [ ] 添加深色/浅色主题切换
- [ ] 支持自定义布局
- [ ] 添加数据导出功能
- [ ] 优化移动端体验

### 技术升级
- [ ] 使用TypeScript增强代码质量
- [ ] 集成前端框架（React/Vue）
- [ ] 添加PWA支持
- [ ] 实现服务端渲染

## 免责声明

本仪表板仅供学习和演示使用，所有数据均为模拟数据，不构成任何投资建议。用户在使用任何投资工具时，都应该：

1. 充分了解投资风险
2. 咨询专业的投资顾问
3. 进行充分的市场调研
4. 根据自己的风险承受能力做出决策

开发者不对任何基于本仪表板信息做出的投资决策承担责任。

## 联系与支持

如有问题或建议，欢迎通过以下方式联系：
- 项目地址：`c:\Users\Polaris\Desktop\cds550AP`
- 创建时间：2025年

---

**投资有风险，入市需谨慎** 📊💼
