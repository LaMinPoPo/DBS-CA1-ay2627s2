-- =====================================================
-- ST0525 Database Systems CA1
-- Comment Management Functions
-- =====================================================

-- These functions support the creation, retrieval and deletion
-- of comments and nested replies associated with product reviews.
-- Business rules and ownership validation are enforced
-- at the database level.

-- Execute after the review and review_comment tables
-- have been created using 01_review_comment_tables.sql.


-- =====================================================
-- Function 1: create_comment()
-- Purpose: Create a comment or nested reply with
--          business rule validation.
-- =====================================================

-- A NULL parent comment ID represents a top-level comment.
-- A non-NULL parent comment ID represents a reply to an existing comment.
-- Returns the automatically generated ID of the newly created comment.

CREATE OR REPLACE FUNCTION public.create_comment(
    p_review_id INTEGER,
    p_member_id INTEGER,
    p_comment_text TEXT,
    p_parent_comment_id INTEGER DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    -- Store the member ID of the original review author
    v_review_author_id INTEGER;

    -- Store the review ID associated with the parent comment
    v_parent_review_id INTEGER;

    -- Store the member ID of the parent comment author
    v_parent_member_id INTEGER;

    -- Store the automatically generated comment ID after insertion
    v_comment_id INTEGER;
BEGIN
    -- 1. Validate member
    -- Ensure that the member submitting the comment exists.
    -- SELECT 1 is used because only the existence of a record
    -- is required rather than its attribute values.
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Validate review and retrieve review author
    -- Retrieve the review author's member ID to enforce
    -- the commenting restrictions applicable to the review author.
    SELECT member_id
    INTO v_review_author_id
    FROM public.review
    WHERE id = p_review_id;

    -- FOUND indicates whether the preceding SELECT retrieved a record.
    -- Reject the request if the specified review does not exist.
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- 3. Validate comment text
    -- Reject NULL values, empty strings and strings containing only spaces.
    -- TRIM removes leading and trailing spaces before validation.
    IF p_comment_text IS NULL
       OR TRIM(p_comment_text) = '' THEN
        RAISE EXCEPTION 'Comment text cannot be empty.';
    END IF;

    -- 4. Determine whether this is a comment or reply
    -- A NULL parent comment ID indicates a top-level comment
    -- that is directly associated with the review.
    IF p_parent_comment_id IS NULL THEN

        -- Review author cannot create a top-level comment
        -- Compare the requesting member ID with the review author's ID.
        -- Only other members are permitted to comment directly
        -- on the review.
        IF p_member_id = v_review_author_id THEN
            RAISE EXCEPTION
                'You cannot comment directly on your own review.';
        END IF;

    ELSE

        -- A non-NULL parent comment ID indicates a nested reply.

        -- 5. Validate parent comment
        -- Retrieve the parent comment's review ID and author ID.
        -- These values are required to validate the relationship
        -- between the reply, parent comment and review.
        SELECT review_id, member_id
        INTO v_parent_review_id, v_parent_member_id
        FROM public.review_comment
        WHERE id = p_parent_comment_id;

        -- Reject the reply if the specified parent comment does not exist.
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Parent comment does not exist.';
        END IF;

        -- 6. Parent comment must belong to the same review
        -- Prevent replies from being associated with a parent comment
        -- belonging to a different review.
        -- This maintains the consistency of the comment hierarchy.
        IF v_parent_review_id <> p_review_id THEN
            RAISE EXCEPTION
                'Parent comment must belong to the same review.';
        END IF;

        -- 7. Review author can only reply to other members
        -- Check whether the requesting member is both the review author
        -- and the author of the parent comment.
        -- This prevents review authors from replying to their own
        -- comments on their own reviews.
        -- The restriction applies specifically to the review author
        -- within the discussion of their own review.
        IF p_member_id = v_review_author_id
           AND p_member_id = v_parent_member_id THEN
            RAISE EXCEPTION
                'You cannot reply to your own comment on your review.';
        END IF;

    END IF;

    -- 8. Insert comment or reply
    -- Insert the record only after all applicable validation checks pass.
    -- Store the parent comment ID to establish the hierarchical relationship.
    -- Remove leading and trailing spaces from the comment content.
    -- The comment ID and creation timestamp are generated automatically
    -- by the review_comment table.
    INSERT INTO public.review_comment (
        review_id,
        member_id,
        parent_comment_id,
        comment_text
    )
    VALUES (
        p_review_id,
        p_member_id,
        p_parent_comment_id,
        TRIM(p_comment_text)
    )
    -- Capture the automatically generated comment ID.
    RETURNING id INTO v_comment_id;

    -- 9. Return newly created comment ID
    -- Allow the application to identify the successfully created comment.
    RETURN v_comment_id;
END;
$$;

-- =====================================================
-- Function 2: get_comments()
-- Purpose: Retrieve all comments and nested replies
--          for a review in hierarchical order.
-- =====================================================

-- Uses a recursive Common Table Expression (CTE) to retrieve
-- comments and replies across multiple nesting levels.
-- Returns comment details, author usernames, parent comment IDs
-- and depth values required for hierarchical frontend display.

CREATE OR REPLACE FUNCTION public.get_comments(
    p_review_id INTEGER
)
RETURNS TABLE (
    comment_id INTEGER,
    review_id INTEGER,
    member_id INTEGER,
    member_username VARCHAR(50),
    parent_comment_id INTEGER,
    comment_text TEXT,
    created_at TIMESTAMP,
    depth INTEGER
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- 1. Validate review
    -- Ensure that the specified review exists before retrieving comments.
    -- Reject requests containing a nonexistent review ID.
    IF NOT EXISTS (
        SELECT 1
        FROM public.review pr
        WHERE pr.id = p_review_id
    ) THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- 2. Retrieve hierarchical comments
    -- RETURN QUERY returns the matching records according to
    -- the result structure defined in RETURNS TABLE.
    -- The recursive CTE builds the comment hierarchy by starting
    -- with top-level comments and repeatedly retrieving their replies.
    RETURN QUERY
    WITH RECURSIVE comment_tree AS (

        -- Anchor query: retrieve top-level comments
        -- The anchor query establishes the starting records
        -- for the recursive comment hierarchy.
        -- Top-level comments have no parent comment.
        SELECT
            rc.id,
            rc.review_id,
            rc.member_id,
            rc.parent_comment_id,
            rc.comment_text,
            rc.created_at,

            -- Assign depth 0 to all top-level comments.
            0 AS depth,

            -- Initialise the hierarchy path using the comment ID.
            -- The path is an integer array used to preserve
            -- the parent-child ordering of comments.
            ARRAY[rc.id] AS path
        FROM public.review_comment rc

        -- Restrict the anchor query to top-level comments
        -- belonging to the specified review.
        WHERE rc.review_id = p_review_id
        AND rc.parent_comment_id IS NULL

        -- Combine top-level comments with recursively retrieved replies.
        UNION ALL

        -- Recursive query: retrieve nested replies
        -- Retrieve child comments whose parent comment IDs match
        -- comments already discovered in the recursive CTE.
        -- Recursion continues until no further child comments are found.
        SELECT
            rc.id,
            rc.review_id,
            rc.member_id,
            rc.parent_comment_id,
            rc.comment_text,
            rc.created_at,

            -- Increase the depth by one for each nesting level.
            -- Depth 1 represents a direct reply to a top-level comment.
            -- Depth 2 represents a reply to a depth 1 comment.
            ct.depth + 1,

            -- Append the current comment ID to its parent's path.
            -- This records the complete ancestry of the nested reply.
            ct.path || rc.id
        FROM public.review_comment rc

        -- Establish the parent-child relationship by matching
        -- each reply's parent comment ID to an existing comment ID
        -- in the recursive CTE.
        JOIN comment_tree ct
            ON rc.parent_comment_id = ct.id

        -- Ensure that all recursively retrieved replies
        -- belong to the same specified review.
        WHERE rc.review_id = p_review_id
    )

    -- 3. Retrieve comment author and order hierarchy
    -- Select the comment details required by the application.
    -- The internal path array is used for sorting but is not returned
    -- because the frontend can reconstruct the hierarchy using
    -- parent comment IDs.
    SELECT
        ct.id,
        ct.review_id,
        ct.member_id,
        m.username,
        ct.parent_comment_id,
        ct.comment_text,
        ct.created_at,
        ct.depth
    FROM comment_tree ct

    -- Join the member table to retrieve the comment author's username
    -- without storing duplicate username values in the comment table.
    JOIN public.member m
        ON ct.member_id = m.id

    -- Sort by the hierarchy path so that each parent comment
    -- appears before its descendant replies.
    -- Comments belonging to the same discussion branch
    -- are displayed together in depth-first order.
    ORDER BY ct.path;

    -- If the review exists but has no comments,
    -- the function returns an empty result set.

END;
$$;

-- =============================================================
-- Delete a comment and its associated nested replies
-- =============================================================

-- Function 3: delete_comment()
-- Allows members to delete only comments that they own.
-- Descendant replies are automatically removed through
-- the self-referencing foreign key with ON DELETE CASCADE.
-- Returns VOID because no result value is required after deletion.

CREATE OR REPLACE FUNCTION public.delete_comment(
    p_comment_id INTEGER,
    p_member_id INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
    -- Store the member ID of the comment's owner
    -- for ownership verification before deletion.
    v_comment_owner INTEGER;
BEGIN
    -- Validate that the member exists
    -- Ensure that the requesting member is a valid member
    -- before performing the deletion operation.
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- Retrieve the owner of the comment
    -- Obtain the member ID associated with the selected comment.
    -- FOR UPDATE locks the selected comment row until the transaction ends.
    -- This prevents concurrent transactions from modifying or deleting
    -- the selected comment during ownership verification and deletion.
    SELECT member_id
    INTO v_comment_owner
    FROM public.review_comment
    WHERE id = p_comment_id
    FOR UPDATE;

    -- Validate that the comment exists
    -- Reject the deletion if the specified comment ID does not exist.
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Comment does not exist.';
    END IF;

    -- Ensure that only the comment owner can delete it
    -- Compare the stored comment owner's ID with the requesting member ID.
    -- Reject attempts to directly delete another member's comment.
    -- This enforces ownership-based access control at the database level.
    IF v_comment_owner <> p_member_id THEN
        RAISE EXCEPTION 'You can only delete your own comments.';
    END IF;

    -- Delete the comment
    -- Associated replies are automatically deleted
    -- through the ON DELETE CASCADE constraint
    -- Restrict the deletion using both the comment ID and member ID
    -- as an additional ownership condition.
    -- Deleting a parent comment also removes its descendant replies,
    -- including replies submitted by other members.
    -- This prevents orphaned replies and maintains the comment hierarchy.
    -- The associated review, product and member records remain unchanged.
    DELETE FROM public.review_comment
    WHERE id = p_comment_id
      AND member_id = p_member_id;

END;
$$;