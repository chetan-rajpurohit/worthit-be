import Snapshot from '../models/Snapshot.js';
import { calculateNetWorth } from './CalculationService.js';
import mongoose from 'mongoose';

export const createSnapshot = async (userId: string | mongoose.Types.ObjectId) => {
  const { totalAssets, totalLiabilities, netWorth, breakdown } = await calculateNetWorth(userId);
  
  const snapshot = new Snapshot({
    userId,
    totalAssets,
    totalLiabilities,
    netWorth,
    ...breakdown,
    createdAt: new Date()
  });

  await snapshot.save();
  return snapshot;
};
