const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const router = express.Router();
const userController = require("../controllers/user.controller");
const authMiddleware = require("../middleware/auth.middleware");
const { adminOnly } = require("../middleware/role.middleware");

const uploadDir = path.join(__dirname, "../../public/uploads/profiles");
if (!fs.existsSync(uploadDir)) {
	fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
	destination: (req, file, cb) => cb(null, uploadDir),
	filename: (req, file, cb) => {
		const ext = path.extname(file.originalname || "");
		cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
	}
});

const upload = multer({
	storage,
	limits: { fileSize: 2 * 1024 * 1024 },
	fileFilter: (req, file, cb) => {
		const allowed = ["image/jpeg", "image/png", "image/webp"];
		if (!allowed.includes(file.mimetype)) {
			return cb(new Error("Only JPG, PNG, and WEBP images are allowed"));
		}
		cb(null, true);
	}
});

// Public routes
router.post("/", upload.single("profilePic"), userController.createUser);
router.post("/login", userController.loginUser);
router.post("/google", userController.googleLogin);

// Protected routes - requires authentication
router.get("/:id", authMiddleware, userController.getUserById);
router.put("/:id", authMiddleware, upload.single("profilePic"), userController.updateUser);

// Admin only routes
router.get("/", authMiddleware, adminOnly, userController.getAllUsers);
router.delete("/:id", authMiddleware, adminOnly, userController.deleteUser);

module.exports = router;
