import { Router } from 'express';
import { getNetWorthSummary, getNetWorthHistory, triggerSnapshot } from '../controllers/netWorthController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.get('/summary', getNetWorthSummary);
router.get('/history', getNetWorthHistory);
router.post('/snapshot', triggerSnapshot);

export default router;
