import express from "express";
import {
  createSportsItem,
  getSportsItems,
  getSportsItemById,
  updateSportsItem,
  deleteSportsItem,
} from "../controllers/sportsItem.controller.js";

const router = express.Router();

router.post("/", createSportsItem);
router.get("/", getSportsItems);
router.get("/:id", getSportsItemById);
router.put("/:id", updateSportsItem);
router.delete("/:id", deleteSportsItem);

export default router;
