
const { query } = require("../config/database");

// 1. Create a review
const createReview = async (memberId, saleOrderItemId, rating, reviewText) => {
  const result = await query(
    "SELECT public.create_review($1, $2, $3, $4) AS review_id",
    [memberId, saleOrderItemId, rating, reviewText]
  );

  return result.rows[0];
};

// 2. Update a review
const updateReview = async (reviewId, memberId, rating, reviewText) => {
  await query(
    "SELECT public.update_review($1, $2, $3, $4)",
    [reviewId, memberId, rating, reviewText]
  );
};

// 3. Delete a review
const deleteReview = async (reviewId, memberId) => {
  await query(
    "SELECT public.delete_review($1, $2)",
    [reviewId, memberId]
  );
};

// 4. Retrieve all reviews belonging to a member

const getReviews = async (memberId) => {
  const result = await query(
    `SELECT
        review_id,
        product_id,
        product_name,
        sale_order_item_id,
        rating,
        review_text,
        created_at::TEXT AS created_at,
        updated_at::TEXT AS updated_at
     FROM public.get_reviews($1)`,
    [memberId]
  );

  return result.rows;
};
// Retrieve eligible purchases for review creation
const getEligiblePurchases = async (memberId) => {
    const result = await query(
        `SELECT
            sale_order_item_id,
            sale_order_id,
            product_id,
            product_name,
            order_datetime::TEXT AS order_datetime,
            quantity
         FROM public.get_eligible_purchases($1)`,
        [memberId]
    );

    return result.rows;
};

module.exports = {
    createReview,
    updateReview,
    deleteReview,
    getReviews,
    getEligiblePurchases
};
