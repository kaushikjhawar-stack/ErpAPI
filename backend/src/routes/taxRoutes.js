
import express from 'express';

import {
  listTaxes,
  getTax,
  createTax,
  updateTax,
  deleteTax,
} from '../controllers/taxController.js';

const router = express.Router();

router.get('/', listTaxes);
router.get('/:id', getTax);
router.post('/', createTax);
router.put('/:id', updateTax);
router.delete('/:id', deleteTax);

export default router;
