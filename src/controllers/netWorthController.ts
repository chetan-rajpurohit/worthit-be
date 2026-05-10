import { Response } from 'express';
import Snapshot from '../models/Snapshot.js';
import { calculateNetWorth } from '../services/CalculationService.js';
import { createSnapshot } from '../services/SnapshotService.js';
import { AuthRequest } from '../middleware/auth.js';

export const getNetWorthSummary = async (req: AuthRequest, res: Response) => {
  const summary = await calculateNetWorth(req.user!.id);
  
  // Calculate month-on-month change
  const lastMonth = new Date();
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  
  const previousSnapshot = await Snapshot.findOne({
    userId: req.user!.id,
    createdAt: { $lt: lastMonth }
  }).sort({ createdAt: -1 });

  const monthChange = previousSnapshot && previousSnapshot.netWorth !== 0 
    ? ((summary.netWorth - previousSnapshot.netWorth) / Math.abs(previousSnapshot.netWorth)) * 100
    : 0;

  res.json({
    ...summary,
    monthChange
  });
};

export const getNetWorthHistory = async (req: AuthRequest, res: Response) => {
  const snapshots = await Snapshot.find({ userId: req.user!.id })
    .sort({ createdAt: -1 })
    .limit(12);
  
  // Return in chronological order for the chart
  res.json(snapshots.reverse());
};

export const triggerSnapshot = async (req: AuthRequest, res: Response) => {
  const snapshot = await createSnapshot(req.user!.id);
  res.status(201).json(snapshot);
};
