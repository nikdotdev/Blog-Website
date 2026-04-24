const Post = require("../models/Post");
const Comment = require("../models/Comment");

// Create a post
exports.createPost = async (req, res, next) => {
  try {
    const { title, content } = req.body;
    if (!title || !content)
      return res.status(400).json({ message: "Title and content required" });

    const post = await Post.create({ title, content, author: req.user._id });
    return res.status(201).json(post);
  } catch (err) {
    next(err);
  }
};

// Get posts with pagination and optional search
exports.getPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const search = req.query.search ? req.query.search.trim() : null;

    const filter = {};
    if (search) filter.title = { $regex: search, $options: "i" };

    const total = await Post.countDocuments(filter);
    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("author", "username _id")
      .select("-comments");

    return res.status(200).json({ page, limit, total, posts });
  } catch (err) {
    next(err);
  }
};

// Get single post by id with comments
exports.getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id).populate(
      "author",
      "username _id"
    );
    if (!post) return res.status(404).json({ message: "Post not found" });

    // Populate comments
    const comments = await Comment.find({ post: post._id })
      .populate("author", "username")
      .sort({ createdAt: -1 });

    return res.status(200).json({ post, comments });
  } catch (err) {
    next(err);
  }
};

// Update post (only author)
exports.updatePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    // Compare string IDs to avoid type mismatches
    if (String(post.author) !== String(req.user._id)) {
      return res
        .status(403)
        .json({ message: "Not authorized - must be author" });
    }

    const { title, content } = req.body;
    if (title !== undefined) post.title = title;
    if (content !== undefined) post.content = content;

    await post.save();
    return res.status(200).json(post);
  } catch (err) {
    next(err);
  }
};

// Delete post (only author)
exports.deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    // Compare string IDs to avoid type mismatches
    if (String(post.author) !== String(req.user._id)) {
      return res
        .status(403)
        .json({ message: "Not authorized - must be author" });
    }

    // delete related comments
    await Comment.deleteMany({ post: post._id });
    await post.remove();

    return res.status(200).json({ message: "Post deleted" });
  } catch (err) {
    next(err);
  }
};

// Like/unlike a post
exports.toggleLike = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const userId = req.user._id;
    const index = post.likes.findIndex((id) => id.equals(userId));
    if (index === -1) {
      post.likes.push(userId);
    } else {
      post.likes.splice(index, 1);
    }

    await post.save();
    return res
      .status(200)
      .json({ likesCount: post.likes.length, liked: index === -1 });
  } catch (err) {
    next(err);
  }
};
