// Import the review model to access review-related database operations
const reviewModel = require("../models/reviewModel");

// Handle database validation errors
// Centralise error handling to maintain consistent API responses
// across all review controller functions
const handleReviewError = (err, res) => {
  // Log the error on the server for debugging purposes
  console.error(err);

  // P0001 represents a custom PostgreSQL exception
  // raised by a database function when validation fails
  if (err.code === "P0001") {
    // Return HTTP 400 (Bad Request) with the database validation message
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  // Handle unexpected server or database errors
  // Return a generic message to avoid exposing internal system details
  return res.status(500).json({
    success: false,
    message: "Server error."
  });
};

// 1. Create a review
const createReview = async (req, res) => {
  try {
    // Retrieve the authenticated member ID from the verified JWT
    // instead of accepting a member ID supplied by the client
    const memberId = req.user.id;

    // Extract the selected purchase, rating and review content
    // from the request body
    const { saleOrderItemId, rating, reviewText } = req.body;

    // Call the review model to create a new review
    // The database function validates purchase ownership, order status,
    // rating, review content and duplicate reviews for the same purchase
    const review = await reviewModel.createReview(
      memberId,
      saleOrderItemId,
      rating,
      reviewText
    );

    // Return HTTP 201 (Created) after successful review creation
    // Include the result returned by the review model
    res.status(201).json({
      success: true,
      message: "Review created successfully.",
      review
    });
  } catch (err) {
    // Pass validation and unexpected errors to the shared error handler
    return handleReviewError(err, res);
  }
};

// 2. Update a review
const updateReview = async (req, res) => {
  try {
    // Retrieve the authenticated member ID from the verified JWT
    const memberId = req.user.id;

    // Extract the selected review ID from the URL route parameter
    const { id } = req.params;

    // Extract the updated rating and review content from the request body
    const { rating, reviewText } = req.body;

    // Call the review model to update the selected review
    // The database function verifies review existence, ownership,
    // rating and review content before allowing the update
    // The original product and purchase associations remain unchanged
    // The database also updates the review's last modified timestamp
    await reviewModel.updateReview(
      id,
      memberId,
      rating,
      reviewText
    );

    // Return HTTP 200 (OK) after a successful review update
    res.json({
      success: true,
      message: "Review updated successfully."
    });
  } catch (err) {
    // Handle ownership violations, validation errors and unexpected errors
    return handleReviewError(err, res);
  }
};

// 3. Delete a review
const deleteReview = async (req, res) => {
  try {
    // Retrieve the authenticated member ID from the verified JWT
    const memberId = req.user.id;

    // Extract the ID of the review selected for deletion
    // from the URL route parameter
    const { id } = req.params;

    // Call the review model to delete the selected review
    // The database function verifies that the review exists
    // and belongs to the authenticated member
    // Associated comments and nested replies are automatically removed
    // through the ON DELETE CASCADE foreign key constraints
    await reviewModel.deleteReview(id, memberId);

    // Return HTTP 200 (OK) after successful review deletion
    res.json({
      success: true,
      message: "Review deleted successfully."
    });
  } catch (err) {
    // Pass deletion and ownership validation errors to the shared handler
    return handleReviewError(err, res);
  }
};

// 4. Retrieve all reviews belonging to a member
const getReviews = async (req, res) => {
  try {
    // Retrieve the authenticated member ID from the verified JWT
    // to ensure that members retrieve only their own reviews
    const memberId = req.user.id;

    // Call the review model to retrieve the member's reviews
    // The database function joins review and product information,
    // filters records by member ID and sorts reviews by creation date
    const reviews = await reviewModel.getReviews(memberId);

    // Return HTTP 200 (OK) with the retrieved review records
    // An empty array indicates that the member has not created any reviews
    res.json({
      success: true,
      reviews
    });
  } catch (err) {
    // Pass review retrieval errors to the shared error handler
    return handleReviewError(err, res);
  }
};

// Retrieve eligible purchases belonging to the authenticated member
const getEligiblePurchases = async (req, res) => {
    try {
        // Retrieve the authenticated member ID from the verified JWT
        const memberId = req.user.id;

        // Call the review model to retrieve eligible purchases
        // The database function retrieves purchases belonging to the member
        // from completed orders that have not already been reviewed
        // Eligibility is determined by the sale order item ID,
        // allowing separate reviews for repeated purchases of the same product
        const purchases = await reviewModel.getEligiblePurchases(memberId);

        // Return HTTP 200 (OK) with the eligible purchase records
        // The frontend uses these records to populate the purchase selection
        // dropdown on the Create Review page
        res.json({
            success: true,
            purchases
        });

    } catch (err) {
        // Pass eligible purchase retrieval errors to the shared error handler
        return handleReviewError(err, res);
    }
};

// Export all review controller functions for use in the review routes
module.exports = {
    createReview,
    updateReview,
    deleteReview,
    getReviews,
    getEligiblePurchases
};