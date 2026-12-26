// Implement the code to delete a review and its associated comments

document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    loadReview();

    document.getElementById("deleteReviewForm")
        .addEventListener("submit", deleteReview);
});


// Retrieve review ID from URL
function getReviewId() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id");
}


// Display read-only star rating
function displayStarRating(rating) {
    const ratingLabels = {
        1: "Very Poor",
        2: "Poor",
        3: "Average",
        4: "Good",
        5: "Excellent"
    };

    document.getElementById("ratingStars").textContent =
        "★".repeat(rating) + "☆".repeat(5 - rating);

    document.getElementById("ratingText").textContent =
        `${rating}/5 - ${ratingLabels[rating]}`;
}


// Retrieve existing review information
async function loadReview() {
    const token = localStorage.getItem("token");
    const reviewId = getReviewId();
    const submitBtn = document.getElementById("submitBtn");

    submitBtn.disabled = true;

    if (!reviewId) {
        showMessage("No review ID was provided.", "error");
        return;
    }

    try {
        const res = await fetch("/api/review/retrieve/all", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (res.status === 401 || res.status === 403) {
            logout();
            return;
        }

        const data = await res.json();

        if (!res.ok || !data.success) {
            showMessage(
                data.message || "Unable to retrieve reviews.",
                "error"
            );
            return;
        }

        // Find the selected review
        const review = data.reviews.find(
            item => String(item.reviewId) === reviewId
        );

        if (!review) {
            showMessage(
                "Review does not exist or does not belong to you.",
                "error"
            );
            return;
        }

        // Populate read-only review information
        document.getElementById("reviewId").value =
            review.reviewId;

        document.getElementById("productName").value =
            review.productName;

        document.getElementById("reviewText").value =
            review.reviewText;

        displayStarRating(Number(review.rating));

        // Enable deletion after successful retrieval
        submitBtn.disabled = false;

    } catch (err) {
        console.error("Error retrieving review:", err);
        showMessage("Cannot connect to server.", "error");
    }
}


// Delete selected review
async function deleteReview(event) {
    event.preventDefault();

    const token = localStorage.getItem("token");
    const reviewId = getReviewId();
    const submitBtn = document.getElementById("submitBtn");

    if (submitBtn.disabled) {
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Deleting...";

    let reviewDeleted = false;

    try {
        const res = await fetch(
            `/api/review/delete/${encodeURIComponent(reviewId)}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (res.status === 401) {
            logout();
            return;
        }

        const data = await res.json();

        if (!res.ok || !data.success) {
            showMessage(
                data.message || "Unable to delete review.",
                "error"
            );
            return;
        }

        reviewDeleted = true;

        showMessage(
            data.message || "Review deleted successfully.",
            "success"
        );

        setTimeout(() => {
            window.location.href = "/review/retrieve/all";
        }, 1000);

    } catch (err) {
        console.error("Error deleting review:", err);
        showMessage("Cannot connect to server.", "error");

    } finally {
        if (!reviewDeleted) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Delete Review";
        }
    }
}


// Display success or error messages
function showMessage(message, type) {
    const msgEl = document.getElementById("message");

    msgEl.textContent = message;
    msgEl.className = `message ${type}`;
}


// Logout
function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("memberId");
    localStorage.removeItem("username");
    localStorage.removeItem("role");

    window.location.href = "/auth/login";
}
