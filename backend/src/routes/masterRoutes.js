import express from "express";

import {
  list,
  getOne,
  create,
  update,
  remove
} from "../controllers/masterController.js";

import {
  listOperationTypes,
  listStyleOperationRates,
  saveStyleOperationRates,
  listFabricationRateHistory,
  saveFabricationRate
} from "../controllers/styleController.js";

import asyncHandler from "../utils/asyncHandler.js";
 
const router = express.Router();

const resources = [
  "groups",
  "ranges",
  "categories",
  "materials",
  "colors",
  "styles",
  "divisions",
  "buyers",
  "suppliers",
  "contractors"
];

// Existing master CRUD routes
for (const resource of resources) {
  router.get(
    `/${resource}`,
    asyncHandler((req, res) => {
      req.params.resource = resource;
      return list(req, res);
    })
  );

  router.post(
    `/${resource}`,
    asyncHandler((req, res) => {
      req.params.resource = resource;
      return create(req, res);
    })
  );

  router.get(
    `/${resource}/:id`,
    asyncHandler((req, res) => {
      req.params.resource = resource;
      return getOne(req, res);
    })
  );

  router.put(
    `/${resource}/:id`,
    asyncHandler((req, res) => {
      req.params.resource = resource;
      return update(req, res);
    })
  );

  router.delete(
    `/${resource}/:id`,
    asyncHandler((req, res) => {
      req.params.resource = resource;
      return remove(req, res);
    })
  );
}

// Style-related routes
router.get(
  "/operation-types",
  asyncHandler(listOperationTypes)
);

router.get(
  "/styles/:id/operation-rates",
  asyncHandler(listStyleOperationRates)
);

router.put(
  "/styles/:id/operation-rates",
  asyncHandler(saveStyleOperationRates)
);

router.get(
  "/styles/:id/fabrication-history",
  asyncHandler(listFabricationRateHistory)
);

router.post(
  "/styles/:id/fabrication-history",
  asyncHandler(saveFabricationRate)
);

export default router;