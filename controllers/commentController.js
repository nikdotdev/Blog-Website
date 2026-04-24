const Comment = require("../models/Comment");
const Post = require("../models/Post");

exports.addComment = async (req, res, next) => {
  try {
    const { text } = req.body;
    const postId = req.params.id;
    if (!text) return res.status(400).json({ message: "Text is required" });

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const comment = await Comment.create({
      text,
      author: req.user._id,
      post: post._id,
    });
    post.comments.push(comment._id);
    await post.save();

    const populated = await comment.populate("author", "username");
    return res.status(201).json(populated);
  } catch (err) {
    next(err);
  }
};

exports.deleteComment = async (req, res, next) => {
  try {
    const commentId = req.params.commentId;
    const comment = await Comment.findById(commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    if (!comment.author.equals(req.user._id))
      return res.status(401).json({ message: "Not authorized" });

    await Post.findByIdAndUpdate(comment.post, {
      $pull: { comments: comment._id },
    });
    await comment.remove();

    return res.status(200).json({ message: "Comment deleted" });
  } catch (err) {
    next(err);
  }
};
