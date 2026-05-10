import { Router } from 'express';
import { refreshPrices, searchMutualFunds, searchStocks, getStockPrice, getCryptoPrice } from '../controllers/priceController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);

router.post('/refresh', refreshPrices);
router.get('/mf/search', searchMutualFunds);
router.get('/stocks/search', searchStocks);
router.get('/stocks/price', getStockPrice);
router.get('/crypto/price', getCryptoPrice);

export default router;
