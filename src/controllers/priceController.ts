import { Response } from 'express';
import axios from 'axios';
import { AuthRequest } from '../middleware/auth.js';
import { refreshUserAssets, fetchStockPrice, fetchCryptoPrice } from '../services/PriceService.js';

export const refreshPrices = async (req: AuthRequest, res: Response) => {
  const result = await refreshUserAssets(req.user!.id);
  res.json(result);
};

export const searchMutualFunds = async (req: AuthRequest, res: Response) => {
  const q = req.query.q as string;
  if (!q || q.trim().length < 2) {
    res.json([]);
    return;
  }
  const { data } = await axios.get(`https://api.mfapi.in/mf/search?q=${encodeURIComponent(q.trim())}`, { timeout: 8000 });
  res.json(data);
};

export const getCryptoPrice = async (req: AuthRequest, res: Response) => {
  const symbol = (req.query.symbol as string)?.toUpperCase();
  if (!symbol) { res.status(400).json({ message: 'symbol required' }); return; }
  const priceINR = await fetchCryptoPrice(symbol);
  if (priceINR === null) { res.status(404).json({ message: 'Price not found' }); return; }
  res.json({ symbol, priceINR: Math.round(priceINR * 100) / 100 });
};

export const getStockPrice = async (req: AuthRequest, res: Response) => {
  const ticker = req.query.ticker as string;
  const exchange = req.query.exchange as 'NSE' | 'BSE';
  if (!ticker || !exchange) { res.status(400).json({ message: 'ticker and exchange required' }); return; }

  const priceINR = await fetchStockPrice(ticker, exchange);
  if (priceINR === null) { res.status(404).json({ message: 'Price not found' }); return; }
  res.json({ ticker, exchange, priceINR: Math.round(priceINR * 100) / 100 });
};

export const searchStocks = async (req: AuthRequest, res: Response) => {
  const q = req.query.q as string;
  if (!q || q.trim().length < 2) {
    res.json([]);
    return;
  }
  try {
    const { data } = await axios.get(
      `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(q.trim())}&lang=en-US&region=IN&quotesCount=15&newsCount=0`,
      { timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json' } }
    );

    console.log('[StockSearch] raw sample:', JSON.stringify(data?.quotes?.slice(0, 2)));

    const quotes: any[] = data?.quotes ?? [];
    const results = quotes
      .filter((item: any) => item.symbol?.endsWith('.NS') || item.symbol?.endsWith('.BO'))
      .map((item: any) => ({
        name: item.shortname || item.longname || item.symbol,
        ticker: item.symbol.replace(/\.(NS|BO)$/, ''),
        exchange: item.symbol.endsWith('.NS') ? 'NSE' : 'BSE',
      }));

    res.json(results);
  } catch (err: any) {
    console.error('[StockSearch] error:', err.message);
    res.json([]);
  }
};
