// Financial Data API Service
class FinancialDataService {
    constructor() {
        // Free API endpoints (with rate limits)
        this.apiEndpoints = {
            // Alpha Vantage (requires API key)
            alphaVantage: {
                baseUrl: 'https://www.alphavantage.co/query',
                apiKey: '6P7IUJ5G8BLS635I',
                functions: {
                    quote: 'GLOBAL_QUOTE',
                    chart: 'TIME_SERIES_INTRADAY',
                    indicators: 'TECHNICAL_INDICATOR'
                }
            },
            // Yahoo Finance alternative (free, limited)
            yahooFinance: {
                baseUrl: 'https://query1.finance.yahoo.com/v8/finance/chart',
                fallbackUrl: 'https://query2.finance.yahoo.com/v8/finance/chart'
            },
            // Finnhub (free tier available)
            finnhub: {
                baseUrl: 'https://finnhub.io/api/v1',
                apiKey: 'd46tv79r01qgc9eujo7gd46tv79r01qgc9eujo80', // Users should replace with their own key
                endpoints: {
                    quote: '/quote',
                    candles: '/stock/candle',
                    news: '/news'
                }
            }
        };
        
        this.cache = new Map();
        this.cacheTimeout = 60000; // 1 minute cache
        this.requestDelay = 12000; // 12 seconds between requests (rate limiting)
        this.lastRequestTime = 0;
        
        // Fallback to mock data if APIs fail
        this.useMockData = false;
        this.mockDataService = new MockDataService();
    }

    // Get real-time stock quote
    async getStockQuote(symbol) {
        try {
            // Try Finnhub first (free tier)
            const data = await this.fetchFromFinnhub(symbol);
            return this.formatQuoteData(data, symbol);
        } catch (error) {
            console.warn(`Finnhub API failed for ${symbol}:`, error);
            
            try {
                // Fallback to Yahoo Finance
                const data = await this.fetchFromYahoo(symbol);
                return this.formatYahooQuote(data, symbol);
            } catch (error2) {
                console.warn(`Yahoo Finance API failed for ${symbol}:`, error2);
                
                // Use mock data as final fallback
                return this.mockDataService.getMockQuote(symbol);
            }
        }
    }

    // Get stock chart data
    async getStockChart(symbol, interval = '1d', range = '1mo') {
        const cacheKey = `chart_${symbol}_${interval}_${range}`;
        
        if (this.cache.has(cacheKey) && this.isCacheValid(this.cache.get(cacheKey).timestamp)) {
            return this.cache.get(cacheKey).data;
        }

        try {
            // Try Yahoo Finance for chart data
            const data = await this.fetchChartFromYahoo(symbol, interval, range);
            const formattedData = this.formatChartData(data);
            
            this.cache.set(cacheKey, {
                data: formattedData,
                timestamp: Date.now()
            });
            
            return formattedData;
        } catch (error) {
            console.warn(`Chart API failed for ${symbol}:`, error);
            
            // Use mock chart data
            return this.mockDataService.getMockChartData(symbol, interval, range);
        }
    }

    // Get technical indicators
    async getTechnicalIndicators(symbol, indicator = 'RSI', period = 14) {
        try {
            // This would typically require a paid API
            // For now, we'll use calculated mock data
            return this.mockDataService.getMockTechnicalIndicators(symbol, indicator, period);
        } catch (error) {
            console.warn(`Technical indicators API failed:`, error);
            return this.mockDataService.getMockTechnicalIndicators(symbol, indicator, period);
        }
    }

    // Get financial news
    async getFinancialNews(symbol, limit = 5) {
        try {
            // Try Finnhub news API
            const news = await this.fetchNewsFromFinnhub(symbol, limit);
            return this.formatNewsData(news);
        } catch (error) {
            console.warn(`News API failed for ${symbol}:`, error);
            
            // Use mock news data with sentiment analysis
            return this.mockDataService.getMockNews(symbol, limit);
        }
    }

    // Finnhub API methods
    async fetchFromFinnhub(symbol) {
        await this.rateLimitDelay();
        
        const url = `${this.apiEndpoints.finnhub.baseUrl}${this.apiEndpoints.finnhub.endpoints.quote}?symbol=${symbol}&token=${this.apiEndpoints.finnhub.apiKey}`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Finnhub API error: ${response.status}`);
        }
        
        return await response.json();
    }

    async fetchNewsFromFinnhub(symbol, limit) {
        await this.rateLimitDelay();
        
        const url = `${this.apiEndpoints.finnhub.baseUrl}/company-news?symbol=${symbol}&from=2024-01-01&to=2024-12-31&token=${this.apiEndpoints.finnhub.apiKey}`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Finnhub news API error: ${response.status}`);
        }
        
        return await response.json();
    }

    // Yahoo Finance API methods
    async fetchFromYahoo(symbol) {
        await this.rateLimitDelay();
        
        const url = `${this.apiEndpoints.yahooFinance.baseUrl}/${symbol}`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Yahoo Finance API error: ${response.status}`);
        }
        
        return await response.json();
    }

    async fetchChartFromYahoo(symbol, interval, range) {
        await this.rateLimitDelay();
        
        const validIntervals = { '1m': '1m', '5m': '5m', '15m': '15m', '1h': '1h', '1d': '1d' };
        const validRanges = { '1d': '1d', '5d': '5d', '1mo': '1mo', '3mo': '3mo', '6mo': '6mo', '1y': '1y' };
        
        const intervalParam = validIntervals[interval] || '1d';
        const rangeParam = validRanges[range] || '1mo';
        
        const url = `${this.apiEndpoints.yahooFinance.baseUrl}/${symbol}?interval=${intervalParam}&range=${rangeParam}`;
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Yahoo Finance chart API error: ${response.status}`);
        }
        
        return await response.json();
    }

    // Data formatting methods
    formatQuoteData(data, symbol) {
        if (!data || !data.c) {
            throw new Error('Invalid quote data format');
        }

        return {
            symbol: symbol,
            price: data.c,
            change: data.d || 0,
            changePercent: data.dp || 0,
            high: data.h || 0,
            low: data.l || 0,
            open: data.o || 0,
            previousClose: data.pc || 0,
            volume: data.v || 0,
            timestamp: Date.now()
        };
    }

    formatYahooQuote(data, symbol) {
        if (!data || !data.chart || !data.chart.result || !data.chart.result[0]) {
            throw new Error('Invalid Yahoo quote data format');
        }

        const result = data.chart.result[0];
        const meta = result.meta;
        const price = meta.regularMarketPrice;
        const previousClose = meta.previousClose;
        const change = price - previousClose;
        const changePercent = (change / previousClose) * 100;

        return {
            symbol: symbol,
            price: price,
            change: change,
            changePercent: changePercent,
            high: meta.regularMarketDayHigh,
            low: meta.regularMarketDayLow,
            open: meta.regularMarketOpen,
            previousClose: previousClose,
            volume: meta.regularMarketVolume,
            timestamp: Date.now()
        };
    }

    formatChartData(data) {
        if (!data || !data.chart || !data.chart.result || !data.chart.result[0]) {
            throw new Error('Invalid chart data format');
        }

        const result = data.chart.result[0];
        const timestamps = result.timestamp;
        const prices = result.indicators.quote[0];
        
        return {
            labels: timestamps.map(ts => new Date(ts * 1000).toLocaleDateString('zh-CN')),
            prices: prices.close,
            volumes: prices.volume,
            highs: prices.high,
            lows: prices.low,
            opens: prices.open
        };
    }

    formatNewsData(news) {
        if (!Array.isArray(news)) {
            throw new Error('Invalid news data format');
        }

        return news.slice(0, 5).map(article => ({
            title: article.headline || article.title,
            summary: article.summary || article.description,
            url: article.url,
            source: article.source,
            publishedAt: article.datetime || article.publishedAt,
            sentiment: this.analyzeSentiment(article.headline || article.title)
        }));
    }

    // Sentiment analysis (simple implementation)
    analyzeSentiment(text) {
        const positiveWords = ['上涨', '增长', '盈利', '利好', '买入', '强势', '突破', '超预期', '积极', '乐观'];
        const negativeWords = ['下跌', '亏损', '利空', '卖出', '弱势', '跌破', '低于预期', '消极', '悲观', '风险'];
        
        const words = text.toLowerCase().split(/\s+/);
        let positiveScore = 0;
        let negativeScore = 0;
        
        words.forEach(word => {
            if (positiveWords.some(pw => word.includes(pw))) positiveScore++;
            if (negativeWords.some(nw => word.includes(nw))) negativeScore++;
        });
        
        const totalWords = words.length;
        const sentiment = (positiveScore - negativeScore) / Math.max(totalWords, 1);
        
        if (sentiment > 0.1) return { label: '积极', score: Math.min(sentiment * 2, 1).toFixed(2) };
        if (sentiment < -0.1) return { label: '消极', score: Math.max(sentiment * 2, -1).toFixed(2) };
        return { label: '中性', score: '0.00' };
    }

    // Utility methods
    async rateLimitDelay() {
        const now = Date.now();
        const timeSinceLastRequest = now - this.lastRequestTime;
        
        if (timeSinceLastRequest < this.requestDelay) {
            const delay = this.requestDelay - timeSinceLastRequest;
            await new Promise(resolve => setTimeout(resolve, delay));
        }
        
        this.lastRequestTime = Date.now();
    }

    isCacheValid(timestamp) {
        return Date.now() - timestamp < this.cacheTimeout;
    }

    // Enable/disable mock data
    setMockData(enabled) {
        this.useMockData = enabled;
    }

    // Get API status
    getApiStatus() {
        return {
            finnhub: this.apiEndpoints.finnhub.apiKey !== 'demo',
            alphaVantage: this.apiEndpoints.alphaVantage.apiKey !== 'demo',
            usingMockData: this.useMockData,
            lastRequestTime: this.lastRequestTime,
            cacheSize: this.cache.size
        };
    }
}

// Mock Data Service (fallback)
class MockDataService {
    getMockQuote(symbol) {
        const basePrice = this.getBasePrice(symbol);
        const change = (Math.random() - 0.5) * 5;
        const changePercent = (change / basePrice) * 100;
        
        return {
            symbol: symbol,
            price: basePrice + change,
            change: change,
            changePercent: changePercent,
            high: basePrice + Math.random() * 3,
            low: basePrice - Math.random() * 3,
            open: basePrice,
            previousClose: basePrice,
            volume: Math.floor(Math.random() * 10000000) + 1000000,
            timestamp: Date.now()
        };
    }

    getMockChartData(symbol, interval, range) {
        const periods = {
            '1d': { points: 24, interval: 1 },
            '1w': { points: 7, interval: 1 },
            '1mo': { points: 30, interval: 1 },
            '3mo': { points: 90, interval: 3 },
            '1y': { points: 365, interval: 7 }
        };

        const config = periods[range] || periods['1mo'];
        const labels = [];
        const prices = [];
        let basePrice = this.getBasePrice(symbol);
        
        for (let i = 0; i < config.points; i++) {
            const date = new Date();
            date.setDate(date.getDate() - (config.points - i));
            labels.push(date.toLocaleDateString('zh-CN'));
            
            const volatility = 0.02;
            const trend = 0.001;
            const change = (Math.random() - 0.5) * volatility + trend;
            basePrice = basePrice * (1 + change);
            prices.push(parseFloat(basePrice.toFixed(2)));
        }
        
        return {
            labels: labels,
            prices: prices,
            volumes: new Array(config.points).fill(0).map(() => Math.floor(Math.random() * 1000000)),
            highs: prices.map(p => p + Math.random() * 2),
            lows: prices.map(p => p - Math.random() * 2),
            opens: prices.map(p => p - Math.random() * 1)
        };
    }

    getMockTechnicalIndicators(symbol, indicator, period) {
        const points = 20;
        const values = [];
        
        for (let i = 0; i < points; i++) {
            let value;
            
            switch (indicator.toUpperCase()) {
                case 'RSI':
                    value = 30 + Math.random() * 40 + Math.sin(i * 0.3) * 15;
                    break;
                case 'MACD':
                    value = (Math.random() - 0.5) * 4 + Math.sin(i * 0.2) * 2;
                    break;
                case 'VOLUME':
                    value = Math.random() * 100 + 20;
                    break;
                default:
                    value = Math.random() * 100;
            }
            
            values.push(parseFloat(value.toFixed(2)));
        }
        
        return {
            indicator: indicator,
            period: period,
            values: values,
            current: values[values.length - 1]
        };
    }

    getMockNews(symbol, limit) {
        const newsTemplates = [
            {
                title: `${symbol}公司Q4财报超预期，营收强劲增长`,
                sentiment: 'positive'
            },
            {
                title: `分析师上调${symbol}目标价，维持买入评级`,
                sentiment: 'positive'
            },
            {
                title: `${symbol}面临供应链挑战，市场销量担忧`,
                sentiment: 'negative'
            },
            {
                title: `${symbol}宣布新的股票回购计划，提振投资者信心`,
                sentiment: 'positive'
            },
            {
                title: `${symbol}技术指标显示震荡整理阶段`,
                sentiment: 'neutral'
            }
        ];
        
        return newsTemplates.slice(0, limit).map((template, index) => ({
            title: template.title,
            summary: `关于${symbol}的最新市场动态和分析...`,
            url: `https://example.com/news/${symbol}/${index}`,
            source: ['财经网', '证券时报', '华尔街见闻', '彭博社'][index % 4],
            publishedAt: new Date(Date.now() - index * 3600000).toISOString(),
            sentiment: {
                positive: { label: '积极', score: (0.6 + Math.random() * 0.4).toFixed(2) },
                negative: { label: '消极', score: (-0.6 - Math.random() * 0.4).toFixed(2) },
                neutral: { label: '中性', score: (Math.random() * 0.2 - 0.1).toFixed(2) }
            }[template.sentiment]
        }));
    }

    getBasePrice(symbol) {
        const basePrices = {
            'AAPL': 175.43,
            'TSLA': 248.91,
            'NVDA': 456.78,
            'MSFT': 378.92,
            'GOOGL': 2845.32,
            'AMZN': 3234.56,
            'META': 198.45,
            'NFLX': 445.67
        };
        
        return basePrices[symbol] || 100.00;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { FinancialDataService, MockDataService };
}