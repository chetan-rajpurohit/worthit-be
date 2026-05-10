import { Response } from 'express';
import Liability from '../models/Liability.js';
import { createSnapshot } from '../services/SnapshotService.js';
import { AuthRequest } from '../middleware/auth.js';

export const createLiability = async (req: AuthRequest, res: Response) => {
  const liability = new Liability({
    ...req.body,
    userId: req.user!.id,
    lastUpdated: new Date()
  });

  await liability.save();
  await createSnapshot(req.user!.id);
  
  res.status(201).json(liability);
};

export const getLiabilities = async (req: AuthRequest, res: Response) => {
  const liabilities = await Liability.find({ userId: req.user!.id }).sort({ createdAt: -1 });
  res.json(liabilities);
};

export const updateLiability = async (req: AuthRequest, res: Response) => {
  const { liabilityId } = req.params;
  
  const liability = await Liability.findOneAndUpdate(
    { _id: liabilityId, userId: req.user!.id },
    { ...req.body, lastUpdated: new Date() },
    { new: true }
  );

  if (!liability) return res.status(404).json({ message: 'Liability not found' });

  await createSnapshot(req.user!.id);
  res.json(liability);
};

export const deleteLiability = async (req: AuthRequest, res: Response) => {
  const { liabilityId } = req.params;
  
  const liability = await Liability.findOneAndDelete({ _id: liabilityId, userId: req.user!.id });
  if (!liability) return res.status(404).json({ message: 'Liability not found' });

  await createSnapshot(req.user!.id);
  res.json({ message: 'Liability deleted' });
};
