import Asset from '../models/Asset.js';
import Liability from '../models/Liability.js';
import mongoose from 'mongoose';

export const calculateNetWorth = async (userId: string | mongoose.Types.ObjectId) => {
  const assets = await Asset.find({ 
    userId, 
    status: { $nin: ['sold', 'archived'] } 
  });
  const liabilities = await Liability.find({ userId });

  const totalAssets = assets.reduce((sum, asset) => sum + asset.amount, 0);
  const totalLiabilities = liabilities.reduce((sum, liability) => sum + liability.amount, 0);
  const netWorth = totalAssets - totalLiabilities;

  // Breakdown Calculations
  const liquidAssets = assets
    .filter(a => ['cash', 'bank'].includes(a.category))
    .reduce((sum, a) => sum + a.amount, 0);
  
  const investmentAssets = assets
    .filter(a => ['mutual fund', 'shares', 'sip', 'fixed deposit', 'crypto', 'retirement', 'business', 'insurance'].includes(a.category))
    .reduce((sum, a) => sum + a.amount, 0);

  const tangibleAssets = assets
    .filter(a => ['physical metals', 'loan given', 'property', 'collectibles'].includes(a.category)) 
    .reduce((sum, a) => sum + a.amount, 0);

  const securedDebt = liabilities
    .filter(l => ['bank loan'].includes(l.category)) 
    .reduce((sum, l) => sum + l.amount, 0);

  const unsecuredDebt = liabilities
    .filter(l => ['credit card', 'personal loan'].includes(l.category))
    .reduce((sum, l) => sum + l.amount, 0);

  return {
    totalAssets,
    totalLiabilities,
    netWorth,
    breakdown: {
      liquidAssets,
      investmentAssets,
      tangibleAssets,
      securedDebt,
      unsecuredDebt
    },
    metrics: {
      liquidAssetsPercent: totalAssets > 0 ? (liquidAssets / totalAssets) * 100 : 0,
      investmentAssetsPercent: totalAssets > 0 ? (investmentAssets / totalAssets) * 100 : 0,
      tangibleAssetsPercent: totalAssets > 0 ? (tangibleAssets / totalAssets) * 100 : 0,
      debtToAssetRatio: totalAssets > 0 ? totalLiabilities / totalAssets : 0,
      assetToLiabilityRatio: totalLiabilities > 0 ? totalAssets / totalLiabilities : totalAssets,
      debtCoverageRatio: totalLiabilities > 0 ? liquidAssets / totalLiabilities : liquidAssets,
      securedDebtPercent: totalLiabilities > 0 ? (securedDebt / totalLiabilities) * 100 : 0,
      unsecuredDebtPercent: totalLiabilities > 0 ? (unsecuredDebt / totalLiabilities) * 100 : 0,
    }
  };
};
