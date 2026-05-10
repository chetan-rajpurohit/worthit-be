import axios from 'axios';
import Asset, { IAsset } from '../models/Asset.js';
import MarketPrice, { IMarketPrice } from '../models/MarketPrice.js';
import { createSnapshot } from './SnapshotService.js';

// ── USD→INR rate cache ────────────────────────────────────────────────────────
let usdToInrCache: number | null = null;
let usdToInrFetchedAt: number = 0;
const USD_INR_TTL_MS = 60 * 60 * 1000; // 1 hour

async function getUSDToINR(): Promise<number> {
  const now = Date.now();
  if (usdToInrCache && now - usdToInrFetchedAt < USD_INR_TTL_MS) {
    return usdToInrCache;
  }
  const { data } = await axios.get(
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
    { timeout: 8000 }
  );
  usdToInrCache = data.usd.inr as number;
  usdToInrFetchedAt = now;
  return usdToInrCache;
}

// ── IST date helper ───────────────────────────────────────────────────────────
function todayIST(): string {
  const now = new Date();
  // IST = UTC + 5:30
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10); // 'YYYY-MM-DD'
}

function isTodayIST(dateStr: string): boolean {
  return dateStr === todayIST();
}

// ── Crypto ────────────────────────────────────────────────────────────────────
export async function fetchCryptoPrice(symbol: string): Promise<number | null> {
  const prices = await fetchCryptoPrices([symbol]);
  return prices[symbol] ?? null;
}

async function fetchCryptoPrices(symbols: string[]): Promise<Record<string, number>> {
  const usdToInr = await getUSDToINR();
  const { data } = await axios.get('https://api.binance.com/api/v3/ticker/price', { timeout: 8000 });
  const allPrices: Array<{ symbol: string; price: string }> = data;

  const result: Record<string, number> = {};
  for (const sym of symbols) {
    const pair = allPrices.find(p => p.symbol === `${sym}USDT`);
    if (pair) {
      result[sym] = parseFloat(pair.price) * usdToInr;
    }
  }
  return result;
}

// ── Stocks ────────────────────────────────────────────────────────────────────
export async function fetchStockPrice(ticker: string, exchange: 'NSE' | 'BSE'): Promise<number | null> {
  const suffix = exchange === 'NSE' ? 'NS' : 'BO';
  const usdToInr = await getUSDToINR();
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${ticker}.${suffix}`;
  const { data } = await axios.get(url, {
    timeout: 10000,
    headers: {
      'User-Agent': 'Mozilla/5.0',
      'Accept': 'application/json',
    },
  });
  const price: number | undefined = data?.chart?.result?.[0]?.meta?.regularMarketPrice;
  if (!price) return null;
  return price * usdToInr;
}

// ── Mutual Funds ──────────────────────────────────────────────────────────────
async function fetchMFPrice(schemeCode: string): Promise<{ nav: number; date: string } | null> {
  const { data } = await axios.get(`https://api.mfapi.in/mf/${schemeCode}`, { timeout: 8000 });
  const latest = data?.data?.[0];
  if (!latest) return null;
  return { nav: parseFloat(latest.nav), date: latest.date };
}

// Converts MFAPI date format (DD-MM-YYYY) to ISO (YYYY-MM-DD)
function normalizeMFDate(mfDate: string): string {
  const parts = mfDate.split('-');
  if (parts.length === 3 && parts[0].length === 2) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return mfDate;
}

// ── Refresh user assets ───────────────────────────────────────────────────────
export async function refreshUserAssets(userId: string): Promise<{ updated: number; priceDate: string }> {
  const assets = await Asset.find({ userId, status: 'active' });

  const bulkOps: any[] = [];
  let updated = 0;
  let latestDate = todayIST();

  // ── Crypto ──────────────────────────────────────────────────────────────────
  const cryptoAssets = assets.filter((a: IAsset) => a.category === 'crypto' && a.cryptoDetails?.tokenName);
  if (cryptoAssets.length > 0) {
    const uniqueTokens: string[] = [...new Set(cryptoAssets.map((a: IAsset) => a.cryptoDetails!.tokenName!))];

    // Check cache
    const cachedPrices = await MarketPrice.find({ type: 'crypto', symbol: { $in: uniqueTokens } });
    const staleTokens: string[] = uniqueTokens.filter((t: string) => {
      const cached = cachedPrices.find((p: IMarketPrice) => p.symbol === t);
      return !cached || !isTodayIST(cached.date);
    });

    let freshPrices: Record<string, number> = {};
    if (staleTokens.length > 0) {
      freshPrices = await fetchCryptoPrices(staleTokens);

      // Upsert MarketPrice for fetched tokens
      for (const token of staleTokens) {
        if (freshPrices[token] !== undefined) {
          await MarketPrice.findOneAndUpdate(
            { symbol: token, type: 'crypto' },
            { name: token, priceINR: freshPrices[token], priceBase: freshPrices[token] / (usdToInrCache || 85), date: todayIST(), fetchedAt: new Date() },
            { upsert: true }
          );
        }
      }
    }

    // Build price map (cache + fresh)
    const priceMap: Record<string, number> = {};
    for (const cp of cachedPrices) {
      if (isTodayIST(cp.date)) priceMap[cp.symbol] = cp.priceINR;
    }
    Object.assign(priceMap, freshPrices);

    for (const asset of cryptoAssets) {
      const token = asset.cryptoDetails!.tokenName!;
      const price = priceMap[token];
      if (price !== undefined) {
        const qty = asset.cryptoDetails?.quantity || 0;
        const newAmount = Math.round(qty * price * 100) / 100;
        bulkOps.push({
          updateOne: {
            filter: { _id: asset._id },
            update: { $set: { amount: newAmount, lastUpdated: new Date() } },
          },
        });
        updated++;
      }
    }
  }

  // ── Stocks ──────────────────────────────────────────────────────────────────
  const stockAssets = assets.filter((a: IAsset) => a.category === 'shares' && a.shareDetails?.ticker && a.shareDetails?.exchange);
  for (const asset of stockAssets) {
    const ticker = asset.shareDetails!.ticker!;
    const exchange = asset.shareDetails!.exchange!;
    const cacheKey = `${ticker}.${exchange}`;

    let priceINR: number | null = null;
    const cached = await MarketPrice.findOne({ symbol: cacheKey, type: 'stock' });

    if (cached && isTodayIST(cached.date)) {
      priceINR = cached.priceINR;
    } else {
      try {
        priceINR = await fetchStockPrice(ticker, exchange);
        if (priceINR !== null) {
          await MarketPrice.findOneAndUpdate(
            { symbol: cacheKey, type: 'stock' },
            { name: asset.name, priceINR, priceBase: priceINR / (usdToInrCache || 85), exchange, date: todayIST(), fetchedAt: new Date() },
            { upsert: true }
          );
        }
      } catch {
        // Skip this stock silently — don't fail the whole refresh
      }
    }

    if (priceINR !== null) {
      const qty = asset.shareDetails?.quantity || 0;
      const newAmount = Math.round(qty * priceINR * 100) / 100;
      bulkOps.push({
        updateOne: {
          filter: { _id: asset._id },
          update: {
            $set: {
              amount: newAmount,
              'shareDetails.currentPrice': priceINR,
              lastUpdated: new Date(),
            },
          },
        },
      });
      updated++;
    }
  }

  // ── Mutual Funds (incl. isSIP=true) ─────────────────────────────────────────
  const mfAssets = assets.filter(
    (a: IAsset) => a.category === 'mutual fund' && a.mutualFundDetails?.schemeCode
  );
  for (const asset of mfAssets) {
    const schemeCode = asset.mutualFundDetails!.schemeCode!;

    let nav: number | null = null;
    let priceDate = todayIST();
    const cached = await MarketPrice.findOne({ symbol: schemeCode, type: 'mf' });

    if (cached && isTodayIST(cached.date)) {
      nav = cached.priceINR;
      priceDate = cached.date;
    } else {
      try {
        const result = await fetchMFPrice(schemeCode);
        if (result) {
          nav = result.nav;
          priceDate = normalizeMFDate(result.date);
          await MarketPrice.findOneAndUpdate(
            { symbol: schemeCode, type: 'mf' },
            { name: asset.name, priceINR: nav, priceBase: nav, date: priceDate, fetchedAt: new Date() },
            { upsert: true }
          );
        }
      } catch {
        // Skip silently
      }
    }

    if (nav !== null) {
      const units = asset.mutualFundDetails?.units || 0;
      const newAmount = units > 0 ? Math.round(units * nav * 100) / 100 : asset.amount;
      bulkOps.push({
        updateOne: {
          filter: { _id: asset._id },
          update: {
            $set: {
              amount: newAmount,
              'mutualFundDetails.nav': nav,
              lastUpdated: new Date(),
            },
          },
        },
      });
      updated++;
      if (priceDate < latestDate) latestDate = priceDate;
    }
  }

  // ── Apply all updates ────────────────────────────────────────────────────────
  if (bulkOps.length > 0) {
    await Asset.bulkWrite(bulkOps);
    await createSnapshot(userId);
  }

  return { updated, priceDate: latestDate };
}

// ── Cron: refresh all active crypto across all users ─────────────────────────
export async function refreshAllActiveCryptoAssets(): Promise<void> {
  try {
    const tokenNames: string[] = await Asset.distinct('cryptoDetails.tokenName', {
      category: 'crypto',
      status: 'active',
      'cryptoDetails.tokenName': { $exists: true, $ne: null },
    });

    if (tokenNames.length === 0) return;

    const freshPrices = await fetchCryptoPrices(tokenNames);
    const today = todayIST();

    // Upsert market prices
    for (const token of Object.keys(freshPrices)) {
      await MarketPrice.findOneAndUpdate(
        { symbol: token, type: 'crypto' },
        { name: token, priceINR: freshPrices[token], priceBase: freshPrices[token] / (usdToInrCache || 85), date: today, fetchedAt: new Date() },
        { upsert: true }
      );
    }

    // Update all affected assets and collect userIds
    const affectedAssets = await Asset.find({
      category: 'crypto',
      status: 'active',
      'cryptoDetails.tokenName': { $in: Object.keys(freshPrices) },
    });

    const bulkOps: any[] = [];
    const affectedUserIds = new Set<string>();

    for (const asset of affectedAssets) {
      const token = asset.cryptoDetails?.tokenName!;
      const price = freshPrices[token];
      if (price !== undefined) {
        const qty = asset.cryptoDetails?.quantity || 0;
        bulkOps.push({
          updateOne: {
            filter: { _id: asset._id },
            update: { $set: { amount: Math.round(qty * price * 100) / 100, lastUpdated: new Date() } },
          },
        });
        affectedUserIds.add(asset.userId.toString());
      }
    }

    if (bulkOps.length > 0) {
      await Asset.bulkWrite(bulkOps);
      for (const uid of affectedUserIds) {
        await createSnapshot(uid);
      }
    }
  } catch (err) {
    console.error('[PriceService] Cron error:', err);
  }
}

export default { refreshUserAssets, refreshAllActiveCryptoAssets };
