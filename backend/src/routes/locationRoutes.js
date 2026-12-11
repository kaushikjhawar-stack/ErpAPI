
import express from 'express';

import {
  listLocations,
  getLocation,
  createLocation,
  updateLocation,
  deleteLocation,
} from '../controllers/locationController.js';

const router = express.Router();

router.get('/', listLocations);
router.get('/:id', getLocation);
router.post('/', createLocation);
router.put('/:id', updateLocation);
router.delete('/:id', deleteLocation);

export default router;
