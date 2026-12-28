-- =====================================================
-- Function 1: create_comment()
-- Purpose: Create a comment or nested reply with
--          business rule validation.
-- =====================================================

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
    v_review_author_id INTEGER;
    v_parent_review_id INTEGER;
    v_parent_member_id INTEGER;
    v_comment_id INTEGER;
BEGIN
    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Validate review and retrieve review author
    SELECT member_id
    INTO v_review_author_id
    FROM public.review
    WHERE id = p_review_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- 3. Validate comment text
    IF p_comment_text IS NULL
       OR TRIM(p_comment_text) = '' THEN
        RAISE EXCEPTION 'Comment text cannot be empty.';
    END IF;

    -- 4. Determine whether this is a comment or reply
    IF p_parent_comment_id IS NULL THEN

        -- Review author cannot create a top-level comment
        IF p_member_id = v_review_author_id THEN
            RAISE EXCEPTION
                'You cannot comment directly on your own review.';
        END IF;

    ELSE

        -- 5. Validate parent comment
        SELECT review_id, member_id
        INTO v_parent_review_id, v_parent_member_id
        FROM public.review_comment
        WHERE id = p_parent_comment_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Parent comment does not exist.';
        END IF;

        -- 6. Parent comment must belong to the same review
        IF v_parent_review_id <> p_review_id THEN
            RAISE EXCEPTION
                'Parent comment must belong to the same review.';
        END IF;

        -- 7. Review author can only reply to other members
        IF p_member_id = v_review_author_id
           AND p_member_id = v_parent_member_id THEN
            RAISE EXCEPTION
                'You cannot reply to your own comment on your review.';
        END IF;

    END IF;

    -- 8. Insert comment or reply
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
    RETURNING id INTO v_comment_id;

    -- 9. Return newly created comment ID
    RETURN v_comment_id;
END;
$$;

-- =====================================================
-- Function 2: get_comments()
-- Purpose: Retrieve all comments and nested replies
--          for a review in hierarchical order.
-- =====================================================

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
    IF NOT EXISTS (
        SELECT 1
        FROM public.review pr
        WHERE pr.id = p_review_id
    ) THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- 2. Retrieve hierarchical comments
    RETURN QUERY
    WITH RECURSIVE comment_tree AS (

        -- Anchor query: retrieve top-level comments
        SELECT
            rc.id,
            rc.review_id,
            rc.member_id,
            rc.parent_comment_id,
            rc.comment_text,
            rc.created_at,
            0 AS depth,
            ARRAY[rc.id] AS path
        FROM public.review_comment rc
        WHERE rc.review_id = p_review_id
        AND rc.parent_comment_id IS NULL

        UNION ALL

        -- Recursive query: retrieve nested replies
        SELECT
            rc.id,
            rc.review_id,
            rc.member_id,
            rc.parent_comment_id,
            rc.comment_text,
            rc.created_at,
            ct.depth + 1,
            ct.path || rc.id
        FROM public.review_comment rc
        JOIN comment_tree ct
            ON rc.parent_comment_id = ct.id
        WHERE rc.review_id = p_review_id
    )

    -- 3. Retrieve comment author and order hierarchy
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
    JOIN public.member m
        ON ct.member_id = m.id
    ORDER BY ct.path;

END;
$$;

-- =============================================================
-- Delete a comment and its associated nested replies
-- =============================================================

CREATE OR REPLACE FUNCTION public.delete_comment(
    p_comment_id INTEGER,
    p_member_id INTEGER
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
    v_comment_owner INTEGER;
BEGIN
    -- Validate that the member exists
    IF NOT EXISTS (
        SELECT 1
        FROM public.member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- Retrieve the owner of the comment
    SELECT member_id
    INTO v_comment_owner
    FROM public.review_comment
    WHERE id = p_comment_id
    FOR UPDATE;

    -- Validate that the comment exists
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Comment does not exist.';
    END IF;

    -- Ensure that only the comment owner can delete it
    IF v_comment_owner <> p_member_id THEN
        RAISE EXCEPTION 'You can only delete your own comments.';
    END IF;

    -- Delete the comment
    -- Associated replies are automatically deleted
    -- through the ON DELETE CASCADE constraint
    DELETE FROM public.review_comment
    WHERE id = p_comment_id
      AND member_id = p_member_id;

END;
$$;