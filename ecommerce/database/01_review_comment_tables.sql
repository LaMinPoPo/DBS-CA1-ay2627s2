-- ==========================================
-- ST0525 Database Systems CA1
-- Review and Comment Table Definitions
-- ==========================================

-- Execute after the original five tables
-- have been created using CreateDbTable.sql.


-- ==========================================
-- 1. Product Review Table
-- ==========================================

CREATE TABLE public.product_review (
    id INTEGER GENERATED ALWAYS AS IDENTITY,

    member_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,

    rating INTEGER NOT NULL,
    review_text TEXT NOT NULL,

    created_at TIMESTAMP WITHOUT TIME ZONE
        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    updated_at TIMESTAMP WITHOUT TIME ZONE
        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    sale_order_item_id INTEGER NOT NULL,

    CONSTRAINT product_review_pkey
        PRIMARY KEY (id),

    CONSTRAINT fk_product_review_member
        FOREIGN KEY (member_id)
        REFERENCES public.member(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_product_review_product
        FOREIGN KEY (product_id)
        REFERENCES public.product(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_product_review_order_item
        FOREIGN KEY (sale_order_item_id)
        REFERENCES public.sale_order_item(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_product_review_rating
        CHECK (rating >= 1 AND rating <= 5),

    CONSTRAINT uq_product_review_order_item
        UNIQUE (sale_order_item_id)
);


-- ==========================================
-- 2. Review Comment Table
-- ==========================================

CREATE TABLE public.review_comment (
    id INTEGER GENERATED ALWAYS AS IDENTITY,

    review_id INTEGER NOT NULL,
    member_id INTEGER NOT NULL,
    parent_comment_id INTEGER,

    comment_text TEXT NOT NULL,

    created_at TIMESTAMP WITHOUT TIME ZONE
        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT review_comment_pkey
        PRIMARY KEY (id),

    CONSTRAINT fk_review_comment_review
        FOREIGN KEY (review_id)
        REFERENCES public.product_review(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_review_comment_member
        FOREIGN KEY (member_id)
        REFERENCES public.member(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_review_comment_parent
        FOREIGN KEY (parent_comment_id)
        REFERENCES public.review_comment(id)
        ON DELETE CASCADE
);
