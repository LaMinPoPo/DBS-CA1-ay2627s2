// Import the database query helper to execute PostgreSQL queries
const { query } = require("../config/database");

// Create a comment or nested reply
// A NULL parentCommentId represents a top-level comment.
// A non-NULL parentCommentId represents a reply to an existing comment.
const createComment = async (
    reviewId,
    memberId,
    commentText,
    parentCommentId = null
) => {
    // Execute the create_comment() PostgreSQL function.
    // Use a parameterised query to separate SQL statements
    // from user-supplied values and prevent SQL injection.
    //
    // The database function handles member and review validation,
    // comment content validation, parent comment verification
    // and commenting restrictions applicable to the review author.
    //
    // The newly generated comment ID is returned using the comment_id alias.
    const result = await query(
        `SELECT public.create_comment(
            $1, $2, $3, $4
        ) AS comment_id`,
        // Supply parameter values in the same order as the SQL placeholders.
        [reviewId, memberId, commentText, parentCommentId]
    );

    // Return the first result row containing the newly created comment ID.
    // The database query helper converts comment_id to commentId.
    return result.rows[0];
};

// Retrieve all comments and nested replies for a review
const getComments = async (reviewId) => {
    // Execute the get_comments() PostgreSQL function.
    // The database function uses a recursive Common Table Expression
    // (CTE) to retrieve top-level comments and their nested replies
    // in hierarchical order.
    //
    // Retrieve the comment author, content, creation timestamp,
    // parent comment ID and nesting depth for frontend display.
    //
    // Cast created_at to TEXT to preserve the timestamp as a string
    // when processed by the existing database query helper.
    // This allows the frontend to format the timestamp correctly
    // without modifying the lecturer-provided database configuration.
    const result = await query(
        `SELECT
            comment_id,
            review_id,
            member_id,
            member_username,
            parent_comment_id,
            comment_text,
            created_at::TEXT AS created_at,
            depth
        FROM public.get_comments($1)`,
        // Supply the review ID as a parameterised query value.
        [reviewId]
    );

    // Return all retrieved comment records to the comment controller.
    // The database query helper converts snake_case column names
    // into camelCase property names for JavaScript integration.
    // An empty array is returned if the review has no comments.
    return result.rows;
};

// Delete a comment and its associated nested replies
const deleteComment = async (commentId, memberId) => {
    // Execute the delete_comment() PostgreSQL function.
    // Pass both the selected comment ID and authenticated member ID
    // to support ownership verification at the database level.
    //
    // The database function validates member existence, comment existence
    // and ownership before allowing the deletion.
    //
    // Associated descendant replies are automatically removed
    // through the self-referencing ON DELETE CASCADE constraint.
    //
    // The database function returns VOID, so no result value
    // needs to be returned to the controller.
    // Database validation exceptions propagate to the controller
    // for appropriate HTTP error handling.
    await query(
        `SELECT public.delete_comment($1, $2)`,
        [commentId, memberId]
    );
};

// Export the model functions for use in commentController.js
module.exports = {
    createComment,
    getComments,
    deleteComment
};