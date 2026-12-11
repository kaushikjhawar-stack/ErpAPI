
import express from 'express';

import {
  listCurrencies,
  getCurrency,
  createCurrency,
  updateCurrency,
  deleteCurrency,
} from '../controllers/currencyController.js';

const router = express.Router();

router.get('/', listCurrencies);
router.get('/:id', getCurrency);
router.post('/', createCurrency);
router.put('/:id', updateCurrency);
router.delete('/:id', deleteCurrency);

export default router;
