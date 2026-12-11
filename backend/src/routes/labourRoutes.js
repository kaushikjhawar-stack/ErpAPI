import express from 'express';

import {
  listLabours,
  getLabour,
  createLabour,
  updateLabour,
  deleteLabour,
} from '../controllers/labourController.js';

const router = express.Router();

router.get('/', listLabours);
router.get('/:id', getLabour);
router.post('/', createLabour);
router.put('/:id', updateLabour);
router.delete('/:id', deleteLabour);

export default router;
