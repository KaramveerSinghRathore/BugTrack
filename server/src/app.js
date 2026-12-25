import express from "express";
import cors from "cors";
import issueRoutes from "./routes/issue.routes.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/v1/issues", issueRoutes);

// Health check route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "BugTrack API is running",
  });
});
app.use(errorHandler);
export default app;
