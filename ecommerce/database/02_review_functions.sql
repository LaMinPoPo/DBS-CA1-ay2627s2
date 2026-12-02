CREATE OR REPLACE FUNCTION create_review(
    p_member_id INTEGER,
    p_product_id INTEGER,
    p_rating INTEGER,
    p_review_text TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_id INTEGER;
BEGIN
    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Validate product
    IF NOT EXISTS (
        SELECT 1
        FROM product
        WHERE id = p_product_id
    ) THEN
        RAISE EXCEPTION 'Product does not exist.';
    END IF;

    -- 3. Validate rating
    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5.';
    END IF;

    -- 4. Validate review text
    IF p_review_text IS NULL OR TRIM(p_review_text) = '' THEN
        RAISE EXCEPTION 'Review text cannot be empty.';
    END IF;

    -- 5. Check for a completed purchase
    IF NOT EXISTS (
        SELECT 1
        FROM sale_order so
        JOIN sale_order_item soi
            ON so.id = soi.sale_order_id
        WHERE so.member_id = p_member_id
          AND soi.product_id = p_product_id
          AND so.status = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION
            'You can only review products from completed orders.';
    END IF;

    -- 6. Prevent duplicate reviews
    IF EXISTS (
        SELECT 1
        FROM product_review
        WHERE member_id = p_member_id
          AND product_id = p_product_id
    ) THEN
        RAISE EXCEPTION
            'You have already reviewed this product.';
    END IF;

    -- 7. Insert the review
    INSERT INTO product_review (
        member_id,
        product_id,
        rating,
        review_text
    )
    VALUES (
        p_member_id,
        p_product_id,
        p_rating,
        TRIM(p_review_text)
    )
    RETURNING id INTO v_review_id;

    -- 8. Return the new review ID
    RETURN v_review_id;
END;
$$;

CREATE OR REPLACE FUNCTION update_review(
    p_review_id INTEGER,
    p_member_id INTEGER,
    p_rating INTEGER,
    p_review_text TEXT
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    -- 1. Check whether the review exists
    IF NOT EXISTS (
        SELECT 1
        FROM product_review
        WHERE id = p_review_id
    ) THEN
        RAISE EXCEPTION 'Review does not exist.';
    END IF;

    -- 2. Check whether the member owns the review
    IF NOT EXISTS (
        SELECT 1
        FROM product_review
        WHERE id = p_review_id
          AND member_id = p_member_id
    ) THEN
        RAISE EXCEPTION
            'You can only update your own reviews.';
    END IF;

    -- 3. Validate rating
    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION
            'Rating must be between 1 and 5.';
    END IF;

    -- 4. Validate review text
    IF p_review_text IS NULL OR TRIM(p_review_text) = '' THEN
        RAISE EXCEPTION
            'Review text cannot be empty.';
    END IF;

    -- 5. Update the review
    UPDATE product_review
    SET
        rating = p_rating,
        review_text = TRIM(p_review_text),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_review_id;

END;
$$;