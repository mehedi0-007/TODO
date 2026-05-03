import { Router } from "express";
import {
  getAllUsers,
  updateUserRole,
  deleteUser,
} from "../controllers/adminController.js";
import { verifyToken, authorizeRoles } from "../middleware/authMiddleware.js";

const router = Router();

router.use(verifyToken, authorizeRoles("admin"));

router.get("/users", getAllUsers);

router.patch("/users/:id/role", updateUserRole);

router.delete("/users/:id", deleteUser);

export default router;
