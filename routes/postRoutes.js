const express = require("express");
const router = express.Router();
const postController = require("../controllers/postController");
const { protect } = require("../middleware/authMiddleware");

router.post("/", protect, postController.createPost);
router.get("/", postController.getPosts);
router.get("/:id", postController.getPostById);
router.put("/:id", protect, postController.updatePost);
router.delete("/:id", protect, postController.deletePost);
router.post("/:id/like", protect, postController.toggleLike);

module.exports = router;
