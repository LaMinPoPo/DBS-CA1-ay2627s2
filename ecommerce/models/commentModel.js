const { query } = require("../config/database");

// Create a comment or nested reply
const createComment = async (
    reviewId,
    memberId,
    commentText,
    parentCommentId = null
) => {
    const result = await query(
        `SELECT public.create_comment(
            $1, $2, $3, $4
        ) AS comment_id`,
        [reviewId, memberId, commentText, parentCommentId]
    );

    return result.rows[0];
};

// Retrieve all comments and nested replies for a review
const getComments = async (reviewId) => {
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
        [reviewId]
    );

    return result.rows;
};

// Delete a comment and its associated nested replies
const deleteComment = async (commentId, memberId) => {
    await query(
        `SELECT public.delete_comment($1, $2)`,
        [commentId, memberId]
    );
};

module.exports = {
    createComment,
    getComments,
    deleteComment
};