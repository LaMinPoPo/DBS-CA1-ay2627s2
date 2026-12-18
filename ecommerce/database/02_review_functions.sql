CREATE OR REPLACE FUNCTION create_review(
    p_member_id INTEGER,
    p_sale_order_item_id INTEGER,
    p_rating INTEGER,
    p_review_text TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_review_id INTEGER;
    v_product_id INTEGER;
BEGIN
    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Validate purchase and retrieve product ID
    SELECT soi.product_id
    INTO v_product_id
    FROM sale_order_item soi
    WHERE soi.id = p_sale_order_item_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Purchase does not exist.';
    END IF;

    -- 3. Check purchase ownership and completed status
    IF NOT EXISTS (
        SELECT 1
        FROM sale_order so
        JOIN sale_order_item soi
            ON so.id = soi.sale_order_id
        WHERE soi.id = p_sale_order_item_id
          AND so.member_id = p_member_id
          AND so.status = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION
            'You can only review your own completed purchases.';
    END IF;

    -- 4. Validate rating
    IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
        RAISE EXCEPTION
            'Rating must be between 1 and 5.';
    END IF;

    -- 5. Validate review text
    IF p_review_text IS NULL OR TRIM(p_review_text) = '' THEN
        RAISE EXCEPTION
            'Review text cannot be empty.';
    END IF;

    -- 6. Prevent duplicate reviews for the same purchase
    IF EXISTS (
        SELECT 1
        FROM product_review
        WHERE sale_order_item_id = p_sale_order_item_id
    ) THEN
        RAISE EXCEPTION
            'You have already reviewed this purchase.';
    END IF;

    -- 7. Insert the review
    INSERT INTO product_review (
        member_id,
        product_id,
        sale_order_item_id,
        rating,
        review_text
    )
    VALUES (
        p_member_id,
        v_product_id,
        p_sale_order_item_id,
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

CREATE OR REPLACE FUNCTION delete_review(
    p_review_id INTEGER,
    p_member_id INTEGER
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
            'You can only delete your own reviews.';
    END IF;

    -- 3. Delete the review
    DELETE FROM product_review
    WHERE id = p_review_id;

    -- Associated comments are automatically deleted
    -- because of ON DELETE CASCADE.

END;
$$;

CREATE OR REPLACE FUNCTION get_reviews(
    p_member_id INTEGER
)
RETURNS TABLE (
    review_id INTEGER,
    product_id INTEGER,
    product_name VARCHAR(255),
    sale_order_item_id INTEGER,
    rating INTEGER,
    review_text TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Retrieve all reviews belonging to the member
    RETURN QUERY
    SELECT
        pr.id,
        pr.product_id,
        p.name,
        pr.sale_order_item_id,
        pr.rating,
        pr.review_text,
        pr.created_at,
        pr.updated_at
    FROM product_review pr
    JOIN product p
        ON pr.product_id = p.id
    WHERE pr.member_id = p_member_id
    ORDER BY pr.created_at DESC, pr.id DESC;

END;
$$;

-- ==================================================
-- 5. Retrieve eligible purchases for review creation
-- ==================================================

CREATE OR REPLACE FUNCTION get_eligible_purchases(
    p_member_id INTEGER
)
RETURNS TABLE (
    sale_order_item_id INTEGER,
    sale_order_id INTEGER,
    product_id INTEGER,
    product_name VARCHAR(255),
    order_datetime TIMESTAMP,
    quantity NUMERIC
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- 1. Validate member
    IF NOT EXISTS (
        SELECT 1
        FROM member
        WHERE id = p_member_id
    ) THEN
        RAISE EXCEPTION 'Member does not exist.';
    END IF;

    -- 2. Retrieve completed purchases without reviews
    RETURN QUERY
    SELECT
        soi.id,
        so.id,
        p.id,
        p.name,
        so.order_datetime,
        soi.quantity
    FROM sale_order_item soi
    JOIN sale_order so
        ON soi.sale_order_id = so.id
    JOIN product p
        ON soi.product_id = p.id
    WHERE so.member_id = p_member_id
      AND so.status = 'COMPLETED'
      AND NOT EXISTS (
          SELECT 1
          FROM product_review pr
          WHERE pr.sale_order_item_id = soi.id
      )
    ORDER BY so.order_datetime DESC, soi.id DESC;

END;
$$;
