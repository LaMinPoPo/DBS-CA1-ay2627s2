// Import the database query helper to execute PostgreSQL queries
const { query } = require("../config/database");

// 1. Create a review
// Associate each review with a specific purchased order item.
// This allows members to review the same product across separate purchases.
const createReview = async (memberId, saleOrderItemId, rating, reviewText) => {
  // Execute the create_review() PostgreSQL function.
  // Use a parameterised query to separate SQL statements
  // from user-supplied values and prevent SQL injection.
  //
  // The database function validates member existence, purchase ownership,
  // completed order status, rating, review content and duplicate reviews.
  //
  // The newly generated review ID is returned using the review_id alias.
  const result = await query(
    "SELECT public.create_review($1, $2, $3, $4) AS review_id",
    // Supply parameter values in the same order as the SQL placeholders.
    [memberId, saleOrderItemId, rating, reviewText]
  );

  // Return the first result row containing the newly created review ID.
  // The database query helper converts review_id to reviewId.
  return result.rows[0];
};

// 2. Update a review
// Allow members to modify the rating and content of their own reviews.
const updateReview = async (reviewId, memberId, rating, reviewText) => {
  // Execute the update_review() PostgreSQL function.
  // Pass the review ID and authenticated member ID for ownership verification.
  //
  // The database function validates review existence, ownership,
  // rating and review content before performing the update.
  // It also updates the review's last modified timestamp.
  //
  // The original member, product and purchase associations remain unchanged.
  // The database function returns VOID, so no result value is required.
  await query(
    "SELECT public.update_review($1, $2, $3, $4)",
    [reviewId, memberId, rating, reviewText]
  );
};

// 3. Delete a review
// Allow members to delete only reviews that they own.
const deleteReview = async (reviewId, memberId) => {
  // Execute the delete_review() PostgreSQL function.
  // Pass both the selected review ID and authenticated member ID
  // to support ownership verification at the database level.
  //
  // The database function validates review existence and ownership
  // before allowing the deletion.
  //
  // Associated comments and nested replies are automatically removed
  // through the ON DELETE CASCADE foreign key constraints.
  //
  // The database function returns VOID, so no result value is required.
  await query(
    "SELECT public.delete_review($1, $2)",
    [reviewId, memberId]
  );
};

// 4. Retrieve all reviews belonging to a member

const getReviews = async (memberId) => {
  // Execute the get_reviews() PostgreSQL function.
  // Retrieve all reviews belonging to the authenticated member.
  //
  // The database function joins the review and product tables
  // to retrieve product names together with review information.
  // Results are sorted by creation timestamp in descending order,
  // followed by review ID in descending order.
  //
  // Cast created_at and updated_at to TEXT to preserve timestamps
  // as strings when processed by the existing database query helper.
  // This allows the frontend to format timestamps correctly
  // without modifying the lecturer-provided database configuration.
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
    // Supply the authenticated member ID as a parameterised query value.
    [memberId]
  );

  // Return all retrieved review records to the review controller.
  // The database query helper converts snake_case column names
  // into camelCase property names for JavaScript integration.
  // An empty array is returned if the member has no reviews.
  return result.rows;
};
// Retrieve eligible purchases for review creation
// Provide purchase records for the dropdown on the Create Review page.
const getEligiblePurchases = async (memberId) => {
    // Execute the get_eligible_purchases() PostgreSQL function.
    //
    // The database function retrieves purchases that:
    // 1. Belong to the authenticated member.
    // 2. Are associated with completed sales orders.
    // 3. Have not already been reviewed.
    //
    // Eligibility is determined by the sale order item ID rather than
    // the product ID, allowing repeated purchases of the same product
    // to be reviewed separately.
    //
    // Cast order_datetime to TEXT to preserve the timestamp as a string
    // for correct formatting in the frontend.
    const result = await query(
        `SELECT
            sale_order_item_id,
            sale_order_id,
            product_id,
            product_name,
            order_datetime::TEXT AS order_datetime,
            quantity
         FROM public.get_eligible_purchases($1)`,
        // Supply the authenticated member ID as a parameterised query value.
        [memberId]
    );

    // Return all eligible purchase records to the review controller.
    // An empty array indicates that the member has no eligible purchases.
    // Purchase eligibility is independently validated again
    // by create_review() when a review is submitted.
    return result.rows;
};

// Export all review model functions for use in reviewController.js.
// Database validation exceptions propagate to the controller
// for appropriate HTTP error handling.
module.exports = {
    createReview,
    updateReview,
    deleteReview,
    getReviews,
    getEligiblePurchases
};