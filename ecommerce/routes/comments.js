// Initialise the Express router for comment operations.
const express = require("express");
const router = express.Router();

// Import the comment controller and JWT authentication middleware.
const commentController = require("../controllers/commentController");
const { verifyToken } = require("../middleware/auth");

// Create a comment or nested reply
// Enforce commenting rules through the create_comment() database function.
router.post(
    "/create",
    verifyToken,
    commentController.createComment
);

// Retrieve all comments and replies for a review
// Use get_comments() with a recursive CTE to retrieve hierarchical comments.
router.get(
    "/retrieve/:reviewId",
    verifyToken,
    commentController.getComments
);

// Delete a comment and its associated nested replies
// Validate ownership through delete_comment() and remove replies via ON DELETE CASCADE.
router.delete(
    "/delete",
    verifyToken,
    commentController.deleteComment
);
// Export the router for registration under /api/comment in app.js.
module.exports = router;