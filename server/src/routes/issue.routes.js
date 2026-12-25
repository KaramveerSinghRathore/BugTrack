import express from "express";
import {
  createIssue,
  getIssues,
  getIssueById,
  updateIssue,
  deleteIssue,
  getDashboardStats,
} from "../controllers/issue.controller.js";

const router = express.Router();

router.get("/", getIssues);
router.post("/", createIssue);
router.get("/dashboard/stats", getDashboardStats);

router.get("/:id", getIssueById);
router.patch("/:id", updateIssue);
router.delete("/:id", deleteIssue);

export default router;