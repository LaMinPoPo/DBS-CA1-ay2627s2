-- ==========================================
-- ST0525 Database Systems CA1
-- Review and Comment Table Definitions
-- ==========================================

-- Execute after the original five tables
-- have been created using CreateDbTable.sql.

-- These additional tables extend the original HydroMax Shop
-- database to support product reviews and hierarchical comments
-- without modifying the schema of the original five tables.


-- ==========================================
-- 1. Product Review Table
-- ==========================================

-- Stores product reviews submitted by members for their purchases.
-- Each sale order item can be associated with a maximum of one review.
-- Members can review the same product again if they purchase it separately.

CREATE TABLE public.review (
    -- Automatically generate a unique identifier for each review
    id INTEGER GENERATED ALWAYS AS IDENTITY,

    -- Identify the member who submitted the review
    -- and the product associated with the review
    member_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,

    -- Store the numerical rating and written review content
    -- Both attributes are mandatory
    rating INTEGER NOT NULL,
    review_text TEXT NOT NULL,

    -- Automatically record the timestamp when a review is created
    created_at TIMESTAMP WITHOUT TIME ZONE
        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Store the timestamp of the most recent review modification
    -- Initially defaults to the creation timestamp
    -- Subsequently updated by the update_review() database function
    updated_at TIMESTAMP WITHOUT TIME ZONE
        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Associate the review with a specific purchased order item
    -- This supports separate reviews for repeated product purchases
    sale_order_item_id INTEGER NOT NULL,

    -- Primary key: uniquely identifies each review record
    -- Enforces entity integrity by preventing duplicate or NULL IDs
    CONSTRAINT product_review_pkey
        PRIMARY KEY (id),

    -- Foreign key: ensures that the review references an existing member
    -- Automatically removes associated reviews when the member is deleted,
    -- provided the deletion is permitted by other database constraints
    CONSTRAINT fk_product_review_member
        FOREIGN KEY (member_id)
        REFERENCES public.member(id)
        ON DELETE CASCADE,

    -- Foreign key: ensures that the reviewed product exists
    -- Automatically removes associated reviews when the product is deleted,
    -- provided the deletion is permitted by other database constraints
    CONSTRAINT fk_product_review_product
        FOREIGN KEY (product_id)
        REFERENCES public.product(id)
        ON DELETE CASCADE,

    -- Foreign key: ensures that the review references an existing purchase
    -- Automatically removes the associated review when the order item is deleted
    -- Purchase ownership and completed order status are separately validated
    -- by the create_review() database function
    CONSTRAINT fk_product_review_order_item
        FOREIGN KEY (sale_order_item_id)
        REFERENCES public.sale_order_item(id)
        ON DELETE CASCADE,

    -- CHECK constraint: restricts ratings to integers between 1 and 5
    -- Enforces domain integrity at the database level
    CONSTRAINT chk_product_review_rating
        CHECK (rating >= 1 AND rating <= 5),

    -- UNIQUE constraint: prevents multiple reviews for the same order item
    -- Unlike a unique constraint on member_id and product_id,
    -- this allows members to review the same product across separate purchases
    CONSTRAINT uq_product_review_order_item
        UNIQUE (sale_order_item_id)
);


-- ==========================================
-- 2. Review Comment Table
-- ==========================================

-- Stores comments and nested replies associated with product reviews.
-- A self-referencing foreign key supports hierarchical discussions
-- without requiring separate tables for comments and replies.

CREATE TABLE public.review_comment (
    -- Automatically generate a unique identifier for each comment or reply
    id INTEGER GENERATED ALWAYS AS IDENTITY,

    -- Identify the review to which the comment belongs
    -- Every comment must be associated with an existing review
    review_id INTEGER NOT NULL,

    -- Identify the member who submitted the comment or reply
    member_id INTEGER NOT NULL,

    -- Identify the parent comment when the record represents a reply
    -- NULL indicates a top-level comment
    -- A non-NULL value references another comment in the same table
    parent_comment_id INTEGER,

    -- Store the written content of the comment or reply
    -- Non-empty content is separately validated by create_comment()
    comment_text TEXT NOT NULL,

    -- Automatically record the timestamp when a comment is created
    -- An updated_at attribute is unnecessary because comment editing
    -- is not supported by the assignment requirements
    created_at TIMESTAMP WITHOUT TIME ZONE
        NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Primary key: uniquely identifies each comment or nested reply
    -- Enforces entity integrity within the review_comment table
    CONSTRAINT review_comment_pkey
        PRIMARY KEY (id),

    -- Foreign key: ensures that each comment belongs to an existing review
    -- Deleting a review automatically removes all its associated comments
    -- and nested replies, preventing orphaned comment records
    CONSTRAINT fk_review_comment_review
        FOREIGN KEY (review_id)
        REFERENCES public.review(id)
        ON DELETE CASCADE,

    -- Foreign key: ensures that the comment author is an existing member
    -- Automatically removes the member's comments when the member is deleted,
    -- provided the deletion is permitted by other database constraints
    CONSTRAINT fk_review_comment_member
        FOREIGN KEY (member_id)
        REFERENCES public.member(id)
        ON DELETE CASCADE,

    -- Self-referencing foreign key: establishes a parent-child relationship
    -- between comments within the same table
    -- Supports multiple levels of nested replies
    -- Deleting a parent comment automatically removes all descendant replies
    -- The create_comment() database function separately validates that
    -- the parent comment belongs to the same review
    CONSTRAINT fk_review_comment_parent
        FOREIGN KEY (parent_comment_id)
        REFERENCES public.review_comment(id)
        ON DELETE CASCADE
);