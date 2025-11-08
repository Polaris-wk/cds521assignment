// Investment Dashboard JavaScript
class InvestmentDashboard {
    constructor() {
        this.currentStock = 'AAPL';
        this.currentPeriod = '1D';
        this.charts = {};
        this.apiService = new FinancialDataService();
        this.colorScheme = 'us'; // 'us' or 'china'
        this.realtimeInterval = null;
        this.init();
        this.autoRefreshInterval = null;
    }

    // Color scheme functionality
    setupColorScheme() {
        this.applyColorScheme();
    }

    applyColorScheme() {
        const body = document.body;
        body.classList.remove('china-scheme');
        if (this.colorScheme === 'china') {
            body.classList.add('china-scheme');
        }
        
        // Re-render components that use color schemes
        this.updateWatchlistPrices();
        this.updatePortfolioValues();
        
        console.log(`Color scheme changed to: ${this.colorScheme}`);
    }

    getPriceChangeColor(change) {
        if (change > 0) {
            return 'price-up';
        } else if (change < 0) {
            return 'price-down';
        }
        return 'price-neutral';
    }

    // Real-time updates
    startRealtimeUpdates() {
        this.stopRealtimeUpdates(); // Clear any existing interval
        
        console.log('Starting real-time updates...');
        
        this.realtimeInterval = setInterval(async () => {
            console.log('Updating real-time data...');
            try {
                await this.updateWatchlistPrices();
                await this.updatePortfolioValues();
                this.updateLastUpdateTime();
            } catch (error) {
                console.error('Real-time update failed:', error);
            }
        }, 5000); // Update every 5 seconds
        
        console.log('Real-time updates started');
    }

    stopRealtimeUpdates() {
        if (this.realtimeInterval) {
            clearInterval(this.realtimeInterval);
            this.realtimeInterval = null;
            console.log('Real-time updates stopped.');
        }
    }

    updateLastUpdateTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        const lastUpdateElement = document.querySelector('.last-update');
        if (lastUpdateElement) {
            lastUpdateElement.textContent = '最后更新: ' + timeString;
        }
    }

    // Auto-refresh functionality
    startAutoRefresh() {
        if (this.autoRefreshInterval) {
            this.stopAutoRefresh();
        }

        this.autoRefreshInterval = setInterval(async () => {
            console.log('Auto-refreshing data...');
            try {
                await this.updateMainChart();
                await this.updateWatchlistPrices();
                await this.updatePortfolioValues();
                await this.updateNewsSentiment(this.currentStock);
                this.updateApiStatus();
            } catch (error) {
                console.error('Auto-refresh failed:', error);
            }
        }, 30000); // Refresh every 30 seconds

        console.log('Auto-refresh started.');
    }

    stopAutoRefresh() {
        if (this.autoRefreshInterval) {
            clearInterval(this.autoRefreshInterval);
            this.autoRefreshInterval = null;
            console.log('Auto-refresh stopped.');
        }
    }

    init() {
        this.setupEventListeners();
        this.initializeCharts();
        this.setupColorScheme();
        this.startDataUpdates();
        this.startRealtimeUpdates();
    }

    setupEventListeners() {
        // Period button controls
        document.querySelectorAll('.period-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentPeriod = e.target.dataset.period;
                this.updateMainChart();
            });
        });

        // Watchlist item clicks
        document.querySelectorAll('.watchlist-item').forEach(item => {
            item.addEventListener('click', () => {
                const stockCode = item.querySelector('.stock-code').textContent;
                this.changeStock(stockCode);
            });
        });

        // Color scheme selector
        const colorSchemeSelector = document.getElementById('color-scheme');
        if (colorSchemeSelector) {
            colorSchemeSelector.addEventListener('change', (e) => {
                this.colorScheme = e.target.value;
                this.applyColorScheme();
                this.updateWatchlist(); // Refresh watchlist to apply new colors
            });
        }

        // Auto-refresh toggle (if needed)
        this.setupAutoRefresh();
        
        // Add API status indicator
        this.updateApiStatus();
    }
    
    // Add API status indicator
    updateApiStatus() {
        const status = this.apiService.getApiStatus();
        const statusElement = document.createElement('div');
        statusElement.className = 'api-status';
        statusElement.innerHTML = `
            <div class="status-indicator ${status.usingMockData ? 'warning' : 'success'}"></div>
            <span>${status.usingMockData ? '使用模拟数据' : '已连接实时数据'}</span>
        `;
        
        // Add to header or footer
        const header = document.querySelector('.header') || document.body;
        const existingStatus = document.querySelector('.api-status');
        if (existingStatus) {
            existingStatus.remove();
        }
        header.appendChild(statusElement);
    }

    // Show loading state
    showLoading(containerId, show) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        let loadingElement = container.querySelector('.loading-overlay');
        
        if (show) {
            if (!loadingElement) {
                loadingElement = document.createElement('div');
                loadingElement.className = 'loading-overlay';
                loadingElement.innerHTML = '<div class="loading-spinner"></div><span>加载中...</span>';
                container.appendChild(loadingElement);
            }
            loadingElement.style.display = 'flex';
        } else if (loadingElement) {
            loadingElement.style.display = 'none';
        }
    }

    initializeCharts() {
        this.initMainChart();
        this.initIndicatorCharts();
    }

    initMainChart() {
        // Destroy existing chart if re-initializing
        if (this.charts.main) {
            try { this.charts.main.destroy(); } catch (e) {}
        }
        const ctx = document.getElementById('stockChart').getContext('2d');
        const ohlcData = this.generateOHLCData();
        
        this.charts.main = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'AAPL - Daily',
                    data: ohlcData,
                    parsing: false,
                    showLine: false,
                    pointRadius: 0,
                    borderWidth: 0,
                    backgroundColor: 'rgba(0,0,0,0)'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        titleColor: '#f1f5f9',
                        bodyColor: '#e2e8f0',
                        borderColor: '#334155',
                        borderWidth: 1,
                        cornerRadius: 8,
                        displayColors: false,
                        callbacks: {
                            label: (ctx) => {
                                const v = ctx.raw;
                                return `O: $${v.o.toFixed(2)}  H: $${v.h.toFixed(2)}  L: $${v.l.toFixed(2)}  C: $${v.c.toFixed(2)}`;
                            }
                        }
                    },
                    candlestickPlugin: {
                        candleWidth: 8,
                        colorUp: '#22c55e',
                        colorDown: '#ef4444',
                        fillUp: '#16a34a',
                        fillDown: '#dc2626'
                    }
                },
                scales: {
                    x: {
                        type: 'time',
                        time: { unit: 'day' },
                        grid: { color: 'rgba(51, 65, 85, 0.3)', borderColor: '#334155' },
                        ticks: { color: '#94a3b8' },
                        title: { display: true, text: 'Date', color: '#cbd5e1', font: { weight: 600 } }
                    },
                    y: {
                        grid: { color: 'rgba(51, 65, 85, 0.3)', borderColor: '#334155' },
                        ticks: { color: '#94a3b8', callback: (v) => '$' + Number(v).toFixed(2) },
                        title: { display: true, text: 'Price ($)', color: '#cbd5e1', font: { weight: 600 } }
                    }
                }
            }
        });
    }

    initIndicatorCharts() {
        // RSI Chart
        const rsiCtx = document.getElementById('rsiChart').getContext('2d');
        const rsiData = this.generateIndicatorData('RSI');
        
        this.charts.rsi = new Chart(rsiCtx, {
            type: 'line',
            data: {
                labels: rsiData.labels,
                datasets: [{
                    data: rsiData.values,
                    borderColor: '#60a5fa',
                    backgroundColor: 'rgba(96, 165, 250, 0.1)',
                    borderWidth: 1,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: { display: false },
                    y: { 
                        display: false,
                        min: 0,
                        max: 100
                    }
                }
            }
        });

        // MACD Chart
        const macdCtx = document.getElementById('macdChart').getContext('2d');
        const macdData = this.generateIndicatorData('MACD');
        
        this.charts.macd = new Chart(macdCtx, {
            type: 'line',
            data: {
                labels: macdData.labels,
                datasets: [{
                    data: macdData.values,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 1,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: { display: false },
                    y: { display: false }
                }
            }
        });

        // Volume Chart
        const volumeCtx = document.getElementById('volumeChart').getContext('2d');
        const volumeData = this.generateIndicatorData('Volume');
        
        this.charts.volume = new Chart(volumeCtx, {
            type: 'bar',
            data: {
                labels: volumeData.labels,
                datasets: [{
                    data: volumeData.values,
                    backgroundColor: 'rgba(139, 92, 246, 0.6)',
                    borderColor: '#8b5cf6',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: { display: false },
                    y: { display: false }
                }
            }
        });
    }

    generateOHLCData() {
        const periodPoints = {
            '1D': 48,
            '1W': 7,
            '1M': 30,
            '3M': 90,
            '1Y': 180
        };
        const points = periodPoints[this.currentPeriod] || 30;
        const data = [];
        let base = 175.43;
        
        for (let i = points; i > 0; i--) {
            const date = new Date();
            if (this.currentPeriod === '1D') {
                date.setHours(date.getHours() - i);
            } else {
                date.setDate(date.getDate() - i);
            }
            const open = base + (Math.random() - 0.5) * 2.0;
            const close = open + (Math.random() - 0.5) * 3.0;
            const high = Math.max(open, close) + Math.random() * 1.5;
            const low = Math.min(open, close) - Math.random() * 1.5;
            base = close;
            data.push({
                x: date,
                o: Number(open.toFixed(2)),
                h: Number(high.toFixed(2)),
                l: Number(low.toFixed(2)),
                c: Number(close.toFixed(2))
            });
        }
        return data;
    }

    generateIndicatorData(indicator) {
        const points = 20;
        const labels = [];
        const values = [];
        
        for (let i = 0; i < points; i++) {
            labels.push(i);
            let value;
            
            switch (indicator) {
                case 'RSI':
                    value = 30 + Math.random() * 40 + Math.sin(i * 0.3) * 15;
                    break;
                case 'MACD':
                    value = (Math.random() - 0.5) * 4 + Math.sin(i * 0.2) * 2;
                    break;
                case 'Volume':
                    value = Math.random() * 100 + 20;
                    break;
            }
            
            values.push(value);
        }
        
        return { labels, values };
    }

    async updateMainChart(symbol = this.currentStock, period = this.currentPeriod) {
        try {
            const newData = this.generateOHLCData();
            this.charts.main.data.datasets[0].data = newData;
        } catch (error) {
            console.error('Failed to update chart, generating data:', error);
            this.charts.main.data.datasets[0].data = this.generateOHLCData();
        }
        this.charts.main.update('none');
    }

    changeStock(stockCode) {
        this.currentStock = stockCode;
        
        // Update chart title
        document.querySelector('.main-chart h3').textContent = `${stockCode} - Daily Chart`;
        
        // Update news sentiment (simulate different stock news)
        this.updateNewsSentiment(stockCode);
        
        // Update insights
        this.updateInsights(stockCode);
        
        // Regenerate chart data for new stock
        this.updateMainChart();
        
        // Update indicator values
        this.updateIndicatorValues();
    }

    // Update news sentiment with real data
    async updateNewsSentiment(stockCode) {
        try {
            const news = await this.apiService.getFinancialNews(stockCode, 5);
            this.updateNewsDisplay(news);
            this.updateSentimentAnalysis(news);
        } catch (error) {
            console.error('Failed to update news sentiment:', error);
            // Fallback to mock news data
            this.updateNewsWithMockData();
        }
    }

    // Update news display
    updateNewsDisplay(news) {
        const newsContainer = document.querySelector('.news-list');
        if (!newsContainer) return;
        
        newsContainer.innerHTML = '';
        
        news.forEach(article => {
            const newsItem = document.createElement('div');
            newsItem.className = 'news-item';
            newsItem.innerHTML = `
                <div class="news-header">
                    <span class="news-source">${article.source}</span>
                    <span class="news-time">${this.formatTimeAgo(article.publishedAt)}</span>
                </div>
                <div class="news-title">${article.title}</div>
                <div class="news-summary">${article.summary}</div>
            `;
            newsContainer.appendChild(newsItem);
        });
    }

    // Update sentiment analysis
    updateSentimentAnalysis(news) {
        if (!news || news.length === 0) return;
        
        const sentiments = news.map(article => article.sentiment);
        const avgScore = sentiments.reduce((sum, s) => sum + parseFloat(s.score), 0) / sentiments.length;
        const positiveCount = sentiments.filter(s => s.label === '积极').length;
        const negativeCount = sentiments.filter(s => s.label === '消极').length;
        const neutralCount = sentiments.filter(s => s.label === '中性').length;
        
        // Update sentiment score
        const sentimentScore = document.querySelector('.sentiment-score');
        if (sentimentScore) {
            sentimentScore.textContent = `${(avgScore * 100).toFixed(1)}%`;
            sentimentScore.className = `sentiment-score ${avgScore > 0 ? 'positive' : 'negative'}`;
        }
        
        // Update sentiment breakdown
        const sentimentBreakdown = document.querySelector('.sentiment-breakdown');
        if (sentimentBreakdown) {
            sentimentBreakdown.innerHTML = `
                <div class="sentiment-bar">
                    <div class="positive-bar" style="width: ${(positiveCount / sentiments.length) * 100}%"></div>
                    <div class="neutral-bar" style="width: ${(neutralCount / sentiments.length) * 100}%"></div>
                    <div class="negative-bar" style="width: ${(negativeCount / sentiments.length) * 100}%"></div>
                </div>
                <div class="sentiment-legend">
                    <span>积极 ${positiveCount}</span>
                    <span>中性 ${neutralCount}</span>
                    <span>消极 ${negativeCount}</span>
                </div>
            `;
        }
    }

    // Format time ago
    formatTimeAgo(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
        
        if (diffInHours < 1) return '刚刚';
        if (diffInHours < 24) return `${diffInHours}小时前`;
        return `${Math.floor(diffInHours / 24)}天前`;
    }

    updateInsights(stockCode) {
        const insights = [
            [
                { icon: '📈', text: `${stockCode} RSI显示超买迹象，建议谨慎追高` },
                { icon: '📰', text: `新闻情绪总体积极，${stockCode}利好因素占主导` },
                { icon: '💹', text: 'MACD指标显示看涨信号，短期趋势向上' },
                { icon: '⚠️', text: '成交量异常放大，需关注后续走势' }
            ],
            [
                { icon: '📊', text: `${stockCode}技术指标显示震荡整理阶段` },
                { icon: '📈', text: '价格突破关键阻力位，有望继续上涨' },
                { icon: '💰', text: '资金流向显示机构资金持续流入' },
                { icon: '🔔', text: '关注即将发布的财报数据' }
            ]
        ];
        
        const insightItems = document.querySelectorAll('.insight-item');
        const selectedInsights = insights[Math.floor(Math.random() * insights.length)];
        
        insightItems.forEach((item, index) => {
            if (selectedInsights[index]) {
                item.querySelector('.insight-icon').textContent = selectedInsights[index].icon;
                item.querySelector('.insight-text').textContent = selectedInsights[index].text;
            }
        });
    }

    updateIndicatorValues() {
        // Simulate updated indicator values
        const indicators = [
            { selector: '.indicator-card:nth-child(1) .indicator-value', values: [68.2, 72.5, 65.8, 78.1] },
            { selector: '.indicator-card:nth-child(2) .indicator-value', values: [1.84, 2.34, -0.56, 3.21] },
            { selector: '.indicator-card:nth-child(3) .indicator-value', values: ['38.2M', '45.2M', '52.1M', '41.8M'] }
        ];
        
        indicators.forEach(indicator => {
            const element = document.querySelector(indicator.selector);
            const randomValue = indicator.values[Math.floor(Math.random() * indicator.values.length)];
            element.textContent = randomValue;
        });
    }

    simulateRealTimeData() {
        setInterval(() => {
            // Update portfolio values
            this.updatePortfolioValues();
            
            // Update watchlist prices
            this.updateWatchlistPrices();
            
            // Update last update time
            this.updateLastUpdateTime();
            
            // Occasionally update insights
            if (Math.random() < 0.1) {
                this.updateInsights(this.currentStock);
            }
        }, 5000); // Update every 5 seconds
    }

    async updatePortfolio() {
        try {
            const portfolioData = await this.getPortfolioData();
            this.renderPortfolio(portfolioData);
        } catch (error) {
            console.error('Failed to update portfolio:', error);
            this.renderPortfolio(this.getMockPortfolioData());
        }
    }

    async updatePortfolioValues() {
        // Update portfolio values in real-time
        const portfolioMetrics = document.querySelector('.portfolio-metrics');
        if (!portfolioMetrics) return;
        
        const metricItems = portfolioMetrics.querySelectorAll('.metric-item');

        try {
            const portfolioData = await this.getPortfolioData();
            
            metricItems.forEach(item => {
                const label = item.querySelector('.metric-label')?.textContent;
                const valueElement = item.querySelector('.metric-value');
                const changeElement = item.querySelector('.metric-change');
                
                if (label === 'Total Assets' && valueElement) {
                    valueElement.textContent = `$${portfolioData.totalAssets.toLocaleString()}`;
                }
                else if (label === 'Daily P&L' && valueElement && changeElement) {
                    const pnlColor = this.getPriceChangeColor(portfolioData.dailyPnl);
                    valueElement.className = `metric-value ${pnlColor}`;
                    valueElement.textContent = `${portfolioData.dailyPnl >= 0 ? '+' : ''}$${portfolioData.dailyPnl.toLocaleString()}`;
                    
                    const pnlPercent = ((portfolioData.dailyPnl / portfolioData.totalAssets) * 100).toFixed(2);
                    changeElement.className = `metric-change ${pnlColor}`;
                    changeElement.textContent = `${pnlPercent >= 0 ? '+' : ''}${pnlPercent}%`;
                }
                else if (label === 'Position Value' && valueElement && changeElement) {
                    const mockChange = 1.8;
                    changeElement.className = `metric-change ${this.getPriceChangeColor(mockChange)}`;
                    changeElement.textContent = `+${mockChange}%`;
                }
            });
        } catch (error) {
            console.warn('Failed to update portfolio values:', error);
        }
    }

    async getPortfolioData() {
        // Simulate portfolio data with real-time updates
        const baseTotal = 1234567;
        const dailyChange = (Math.random() - 0.5) * 50000;
        const totalReturn = (Math.random() - 0.5) * 30;

        return {
            totalAssets: baseTotal + dailyChange,
            dailyPnl: dailyChange,
            totalReturn: totalReturn
        };
    }

    renderPortfolio(portfolioData) {
        const totalAssets = document.getElementById('total-assets');
        const dailyPnl = document.getElementById('daily-pnl');
        const totalReturn = document.getElementById('total-return');

        if (totalAssets) {
            totalAssets.textContent = `$${portfolioData.totalAssets.toLocaleString()}`;
        }

        if (dailyPnl) {
            const pnlColor = this.getPriceChangeColor(portfolioData.dailyPnl);
            dailyPnl.className = `stat-value ${pnlColor}`;
            dailyPnl.textContent = `${portfolioData.dailyPnl >= 0 ? '+' : ''}$${portfolioData.dailyPnl.toLocaleString()}`;
        }

        if (totalReturn) {
            const returnColor = this.getPriceChangeColor(portfolioData.totalReturn);
            totalReturn.className = `stat-value ${returnColor}`;
            totalReturn.textContent = `${portfolioData.totalReturn >= 0 ? '+' : ''}${portfolioData.totalReturn.toFixed(2)}%`;
        }
    }

    getMockPortfolioData() {
        return {
            totalAssets: 1234567,
            dailyPnl: 12345,
            totalReturn: 15.67
        };
    }

    // Update watchlist with real data
    async updateWatchlistPrices() {
        const watchlistItems = ['TSLA', 'NVDA', 'MSFT', 'GOOGL', 'AMZN'];
        
        console.log('Updating watchlist prices...');
        
        try {
            for (let symbol of watchlistItems) {
                const quote = await this.apiService.getStockQuote(symbol);
                this.updateWatchlistItem(symbol, quote);
            }
            console.log('Watchlist prices updated successfully');
        } catch (error) {
            console.error('Failed to update watchlist:', error);
            // Fallback to mock data
            this.updateWatchlistWithMockData();
        }
    }

    // Render watchlist with color-scheme-aware styling
    renderWatchlist(stockData) {
        const watchlistContainer = document.getElementById('watchlist');
        if (!watchlistContainer) return;

        watchlistContainer.innerHTML = stockData.map(stock => {
            const changeColor = this.getPriceChangeColor(stock.change);
            const changeSign = stock.change >= 0 ? '+' : '';
            const percentSign = stock.changePercent >= 0 ? '+' : '';
            
            return `
                <div class="watchlist-item" data-symbol="${stock.symbol}">
                    <div class="stock-info">
                        <span class="symbol">${stock.symbol}</span>
                        <span class="name">${stock.name}</span>
                    </div>
                    <div class="price-info">
                        <span class="price">$${stock.price.toFixed(2)}</span>
                        <span class="change ${changeColor}">
                            ${changeSign}${stock.change.toFixed(2)} (${percentSign}${stock.changePercent.toFixed(2)}%)
                        </span>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Update individual watchlist item
    updateWatchlistItem(symbol, quote) {
        // Find all watchlist items and check the symbol
        const watchlistItems = document.querySelectorAll('.watchlist-item');
        let targetItem = null;
        
        watchlistItems.forEach(item => {
            const codeElement = item.querySelector('.stock-code');
            if (codeElement && codeElement.textContent === symbol) {
                targetItem = item;
            }
        });
        
        if (targetItem) {
            const priceElement = targetItem.querySelector('.stock-price');
            const changeElement = targetItem.querySelector('.stock-change');
            
            if (priceElement) {
                priceElement.textContent = `$${quote.price.toFixed(2)}`;
            }
            
            if (changeElement) {
                const changeText = `${quote.changePercent >= 0 ? '+' : ''}${quote.changePercent.toFixed(2)}%`;
                changeElement.textContent = changeText;
                
                // Apply color scheme - remove old classes first
                changeElement.classList.remove('price-up', 'price-down', 'price-neutral');
                
                // Apply color scheme
                const changeColor = this.getPriceChangeColor(quote.change);
                changeElement.classList.add(changeColor);
            }
        }
    }

    updateLastUpdateTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit' 
        });
        document.querySelector('.last-update').textContent = 'Last Update: ' + timeString;
    }

    setupAutoRefresh() {
        // Add auto-refresh functionality if needed
        const refreshButton = document.createElement('button');
        refreshButton.textContent = '🔄';
        refreshButton.className = 'refresh-btn';
        refreshButton.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: rgba(59, 130, 246, 0.8);
            color: white;
            border: none;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            cursor: pointer;
            font-size: 16px;
            z-index: 1000;
            transition: all 0.3s ease;
        `;
        
        refreshButton.addEventListener('click', () => {
            refreshButton.style.transform = 'rotate(360deg)';
            this.refreshAllData();
            setTimeout(() => {
                refreshButton.style.transform = 'rotate(0deg)';
            }, 300);
        });
        
        document.body.appendChild(refreshButton);
    }

    refreshAllData() {
        // Refresh all charts and data
        this.updateMainChart();
        this.updateIndicatorValues();
        this.updatePortfolioValues();
        this.updateWatchlistPrices();
        this.updateLastUpdateTime();
        
        // Add visual feedback
        document.querySelectorAll('.card').forEach(card => {
            card.style.opacity = '0.7';
            setTimeout(() => {
                card.style.opacity = '1';
            }, 300);
        });
    }

    startDataUpdates() {
        // Start the real-time data simulation
        this.simulateRealTimeData();
        
        // Initial update
        this.updateLastUpdateTime();
        
        console.log('Investment Dashboard initialized successfully');
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.investmentDashboard = new InvestmentDashboard();
});

// Utility functions
function formatCurrency(value, currency = '¥') {
    return currency + value.toLocaleString();
}

function formatPercentage(value) {
    return (value >= 0 ? '+' : '') + value.toFixed(2) + '%';
}

function getRandomElement(array) {
    return array[Math.floor(Math.random() * array.length)];
}

// Error handling
window.addEventListener('error', (e) => {
    console.error('Dashboard Error:', e.error);
});

// Performance monitoring
if (window.performance) {
    window.addEventListener('load', () => {
        const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
        console.log(`Dashboard loaded in ${loadTime}ms`);
    });
}