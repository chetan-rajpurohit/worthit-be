import { Router } from 'express';
import { createLiability, getLiabilities, updateLiability, deleteLiability } from '../controllers/liabilityController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.post('/', createLiability);
router.get('/', getLiabilities);
router.patch('/:liabilityId', updateLiability);
router.delete('/:liabilityId', deleteLiability);

export default router;
