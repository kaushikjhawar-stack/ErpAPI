
import { Router } from 'express';
import asyncHandler  from '../utils/asyncHandler.js';

import {
  listCostings,
  getCosting,
  createCosting,
  updateCosting,
  deleteCosting,
  addMaterial,
  savePackingItems,
  updateMaterial,
  deleteMaterial,
  saveLabour,
  saveCharges,
  calculate,
  approveCosting,
  getCostingReport,
} from '../controllers/costingController.js';

const router = Router();

// ============================================
// COSTING REGISTER
// ============================================

// GET /api/costing
// List all costing records
router.get('/', asyncHandler(listCostings));

// POST /api/costing
// Create a new costing record
router.post('/', asyncHandler(createCosting));

// ============================================
// SINGLE COSTING RECORD
// ============================================

// GET /api/costing/:id
router.get('/:id', asyncHandler(getCosting));

// PUT /api/costing/:id
router.put('/:id', asyncHandler(updateCosting));

// DELETE /api/costing/:id
router.delete('/:id', asyncHandler(deleteCosting));

// ============================================
// COSTING MATERIALS
// ============================================

// POST /api/costing/:id/materials
router.post('/:id/materials', asyncHandler(addMaterial));

// PUT /api/costing/:id/materials/:materialId
router.put('/:id/materials/:materialId', asyncHandler(updateMaterial));

// DELETE /api/costing/:id/materials/:materialId
router.delete('/:id/materials/:materialId', asyncHandler(deleteMaterial));

// Save packing detail rows
router.put('/:id/packing-items', asyncHandler(savePackingItems));

// ============================================
// COSTING LABOUR
// ============================================

// PUT /api/costing/:id/labour
router.put('/:id/labour', asyncHandler(saveLabour));

// ============================================
// COSTING ADDITIONAL CHARGES
// ============================================

// PUT /api/costing/:id/charges
router.put('/:id/charges', asyncHandler(saveCharges));

// ============================================
// COST CALCULATION
// ============================================

// POST /api/costing/:id/calculate
router.post('/:id/calculate', asyncHandler(calculate));

// ============================================
// COSTING APPROVAL
// ============================================

// PATCH /api/costing/:id/approve
router.patch('/:id/approve', asyncHandler(approveCosting));

// ============================================
// COSTING REPORT
// ============================================

// GET /api/costing/:id/report
router.get('/:id/report', asyncHandler(getCostingReport));

export default router;
