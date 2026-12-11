import { Router } from "express";
import {
  listMachineOperators,
  getMachineOperator,
  createMachineOperator,
  updateMachineOperator,
  deleteMachineOperator,
} from "../controllers/machineOperatorController.js";

const router = Router();

router.get("/", listMachineOperators);
router.get("/:id", getMachineOperator);
router.post("/", createMachineOperator);
router.put("/:id", updateMachineOperator);
router.delete("/:id", deleteMachineOperator);

export default router;
