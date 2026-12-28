
const reviewModel = require("../models/reviewModel");

// Handle database validation errors
const handleReviewError = (err, res) => {
  console.error(err);

  if (err.code === "P0001") {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  return res.status(500).json({
    success: false,
    message: "Server error."
  });
};

// 1. Create a review
const createReview = async (req, res) => {
  try {
    const memberId = req.user.id;
    const { saleOrderItemId, rating, reviewText } = req.body;

    const review = await reviewModel.createReview(
      memberId,
      saleOrderItemId,
      rating,
      reviewText
    );

    res.status(201).json({
      success: true,
      message: "Review created successfully.",
      review
    });
  } catch (err) {
    return handleReviewError(err, res);
  }
};

// 2. Update a review
const updateReview = async (req, res) => {
  try {
    const memberId = req.user.id;
    const { id } = req.params;
    const { rating, reviewText } = req.body;

    await reviewModel.updateReview(
      id,
      memberId,
      rating,
      reviewText
    );

    res.json({
      success: true,
      message: "Review updated successfully."
    });
  } catch (err) {
    return handleReviewError(err, res);
  }
};

// 3. Delete a review
const deleteReview = async (req, res) => {
  try {
    const memberId = req.user.id;
    const { id } = req.params;

    await reviewModel.deleteReview(id, memberId);

    res.json({
      success: true,
      message: "Review deleted successfully."
    });
  } catch (err) {
    return handleReviewError(err, res);
  }
};

// 4. Retrieve all reviews belonging to a member
const getReviews = async (req, res) => {
  try {
    const memberId = req.user.id;

    const reviews = await reviewModel.getReviews(memberId);

    res.json({
      success: true,
      reviews
    });
  } catch (err) {
    return handleReviewError(err, res);
  }
};

// Retrieve eligible purchases belonging to the authenticated member
const getEligiblePurchases = async (req, res) => {
    try {
        const memberId = req.user.id;

        const purchases = await reviewModel.getEligiblePurchases(memberId);

        res.json({
            success: true,
            purchases
        });

    } catch (err) {
        return handleReviewError(err, res);
    }
};

module.exports = {
    createReview,
    updateReview,
    deleteReview,
    getReviews,
    getEligiblePurchases
};