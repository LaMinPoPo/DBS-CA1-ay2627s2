// Import the comment model to access database-related operations
const commentModel = require("../models/commentModel");

// Handle database errors
// Centralise error handling for all comment controller functions
// to maintain consistent API responses and avoid duplicated logic
const handleCommentError = (error, res) => {
    // Log the error on the server for debugging purposes
    console.error("Comment error:", error.message);

    // Custom PostgreSQL validation exceptions
    // P0001 represents an exception raised by a database function
    // Return the database validation message to the frontend
    if (error.code === "P0001") {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    // Invalid input data type
    // 22P02: Invalid text representation for a data type
    // 22003: Numeric value out of range
    if (error.code === "22P02" || error.code === "22003") {
        return res.status(400).json({
            success: false,
            message: "Invalid input value."
        });
    }

    // Unexpected server errors
    // Return a generic error message to avoid exposing internal system details
    return res.status(500).json({
        success: false,
        message: "An unexpected error occurred."
    });
};

// Create a comment or nested reply
const createComment = async (req, res) => {
    try {
        // Retrieve the authenticated member ID from the verified JWT
        // instead of trusting a member ID supplied by the client
        const memberId = req.user.id;

        // Extract comment information from the request body
        // A null parentCommentId represents a top-level comment
        // An existing parentCommentId represents a reply to another comment
        const {
            reviewId,
            commentText,
            parentCommentId = null
        } = req.body;

        // Call the comment model to create a comment or nested reply
        // The database function validates the member, review, comment content,
        // parent comment relationship and applicable commenting restrictions
        const comment = await commentModel.createComment(
            reviewId,
            memberId,
            commentText,
            parentCommentId
        );

        // Return HTTP 201 (Created) after successful comment creation
        // Include the result returned by the comment model
        return res.status(201).json({
            success: true,
            message: "Comment created successfully.",
            comment
        });

    } catch (error) {
        // Pass validation and unexpected errors to the shared error handler
        return handleCommentError(error, res);
    }
};

// Retrieve all comments and nested replies for a review
const getComments = async (req, res) => {
    try {
        // Extract the review ID from the URL route parameter
        const { reviewId } = req.params;

        // Call the comment model to retrieve comments for the selected review
        // The database function uses a recursive CTE to retrieve top-level
        // comments and their nested replies in hierarchical order
        const comments = await commentModel.getComments(
            reviewId
        );

        // Return HTTP 200 (OK) with the retrieved comments
        // The frontend uses the parent comment IDs to display nested replies
        // An empty result indicates that the review has no comments
        return res.status(200).json({
            success: true,
            comments
        });

    } catch (error) {
        // Pass retrieval errors to the shared error handler
        return handleCommentError(error, res);
    }
};

// Delete a comment and its associated nested replies
const deleteComment = async (req, res) => {
    try {
        // Retrieve the authenticated member ID from the verified JWT
        // This prevents clients from supplying another member's identity
        const memberId = req.user.id;

        // Extract the ID of the comment selected for deletion
        const { commentId } = req.body;

        // Call the comment model to delete the selected comment
        // The database function verifies that the comment exists
        // and belongs to the authenticated member
        // Associated descendant replies are automatically removed
        // through the ON DELETE CASCADE foreign key constraint
        await commentModel.deleteComment(
            commentId,
            memberId
        );

        // Return HTTP 200 (OK) after successful comment deletion
        return res.status(200).json({
            success: true,
            message: "Comment deleted successfully."
        });

    } catch (error) {
        // Handle ownership violations, invalid inputs and unexpected errors
        // using the shared error handler
        return handleCommentError(error, res);
    }
};

// Export the controller functions for use in the comment routes
module.exports = {
    createComment,
    getComments,
    deleteComment
};