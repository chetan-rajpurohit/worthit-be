import { Router } from 'express';
import { createAsset, getAssets, updateAsset, deleteAsset, liquidateAsset } from '../controllers/assetController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.post('/', createAsset);
router.get('/', getAssets);
router.patch('/:assetId', updateAsset);
router.post('/:assetId/liquidate', liquidateAsset);
router.delete('/:assetId', deleteAsset);

export default router;
