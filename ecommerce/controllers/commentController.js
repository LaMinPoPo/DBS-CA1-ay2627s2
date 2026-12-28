const commentModel = require("../models/commentModel");

// Handle database errors
const handleCommentError = (error, res) => {
    console.error("Comment error:", error.message);

    // Custom PostgreSQL validation exceptions
    if (error.code === "P0001") {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    // Invalid input data type
    if (error.code === "22P02" || error.code === "22003") {
        return res.status(400).json({
            success: false,
            message: "Invalid input value."
        });
    }

    // Unexpected server errors
    return res.status(500).json({
        success: false,
        message: "An unexpected error occurred."
    });
};

// Create a comment or nested reply
const createComment = async (req, res) => {
    try {
        const memberId = req.user.id;

        const {
            reviewId,
            commentText,
            parentCommentId = null
        } = req.body;

        const comment = await commentModel.createComment(
            reviewId,
            memberId,
            commentText,
            parentCommentId
        );

        return res.status(201).json({
            success: true,
            message: "Comment created successfully.",
            comment
        });

    } catch (error) {
        return handleCommentError(error, res);
    }
};

// Retrieve all comments and nested replies for a review
const getComments = async (req, res) => {
    try {
        const { reviewId } = req.params;

        const comments = await commentModel.getComments(
            reviewId
        );

        return res.status(200).json({
            success: true,
            comments
        });

    } catch (error) {
        return handleCommentError(error, res);
    }
};

// Delete a comment and its associated nested replies
const deleteComment = async (req, res) => {
    try {
        const memberId = req.user.id;
        const { commentId } = req.body;

        await commentModel.deleteComment(
            commentId,
            memberId
        );

        return res.status(200).json({
            success: true,
            message: "Comment deleted successfully."
        });

    } catch (error) {
        return handleCommentError(error, res);
    }
};

module.exports = {
    createComment,
    getComments,
    deleteComment
};