const express = require("express");
const router = express.Router();
const commentController = require("../controllers/commentController");
const { protect } = require("../middleware/authMiddleware");

// Add comment to a post
router.post("/posts/:id/comments", protect, commentController.addComment);

// Delete a comment
router.delete("/comments/:commentId", protect, commentController.deleteComment);

module.exports = router;
