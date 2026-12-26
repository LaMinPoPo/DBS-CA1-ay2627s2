const express = require("express");
const router = express.Router();

const commentController = require("../controllers/commentController");
const { verifyToken } = require("../middleware/auth");

// Create a comment or nested reply
router.post(
    "/create",
    verifyToken,
    commentController.createComment
);

// Retrieve all comments and replies for a review
router.get(
    "/retrieve/:reviewId",
    verifyToken,
    commentController.getComments
);

module.exports = router;