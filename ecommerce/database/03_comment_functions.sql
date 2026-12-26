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
    FROM public.product_review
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