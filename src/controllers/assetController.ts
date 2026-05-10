import { Response } from 'express';
import Asset from '../models/Asset.js';
import { createSnapshot } from '../services/SnapshotService.js';
import { AuthRequest } from '../middleware/auth.js';

export const createAsset = async (req: AuthRequest, res: Response) => {
  const asset = new Asset({
    ...req.body,
    userId: req.user!.id,
    lastUpdated: new Date()
  });

  await asset.save();
  await createSnapshot(req.user!.id);
  
  res.status(201).json(asset);
};

export const getAssets = async (req: AuthRequest, res: Response) => {
  const assets = await Asset.find({ userId: req.user!.id }).sort({ createdAt: -1 });
  res.json(assets);
};

export const updateAsset = async (req: AuthRequest, res: Response) => {
  const { assetId } = req.params;
  
  const asset = await Asset.findOneAndUpdate(
    { _id: assetId, userId: req.user!.id },
    { ...req.body, lastUpdated: new Date() },
    { new: true }
  );

  if (!asset) return res.status(404).json({ message: 'Asset not found' });

  await createSnapshot(req.user!.id);
  res.json(asset);
};

export const liquidateAsset = async (req: AuthRequest, res: Response) => {
  const { assetId } = req.params;
  const { salePrice, destinationAssetId } = req.body;
  
  const asset = await Asset.findOne({ _id: assetId, userId: req.user!.id });
  if (!asset) return res.status(404).json({ message: 'Asset not found' });

  // 1. Mark original asset as sold
  asset.status = 'sold';
  await asset.save();

  // 2. If a destination asset (e.g. Bank) is provided, increase its value
  if (destinationAssetId) {
    await Asset.findOneAndUpdate(
      { _id: destinationAssetId, userId: req.user!.id },
      { $inc: { amount: salePrice || asset.amount }, lastUpdated: new Date() }
    );
  }

  await createSnapshot(req.user!.id);
  res.json({ message: 'Asset liquidated successfully', asset });
};

export const deleteAsset = async (req: AuthRequest, res: Response) => {
  const { assetId } = req.params;
  
  const asset = await Asset.findOneAndDelete({ _id: assetId, userId: req.user!.id });
  if (!asset) return res.status(404).json({ message: 'Asset not found' });

  await createSnapshot(req.user!.id);
  res.json({ message: 'Asset deleted' });
};
