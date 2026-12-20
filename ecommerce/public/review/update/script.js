// Implement the review update functionality

document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    initializeStarRating();
    loadReview();

    document.getElementById("updateReviewForm")
        .addEventListener("submit", updateReview);
});


// Retrieve review ID from URL
function getReviewId() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id");
}


// Initialize clickable star rating
function initializeStarRating() {
    const stars = document.querySelectorAll('input[name="rating"]');

    stars.forEach(star => {
        star.addEventListener("change", () => {
            displayStarRating(Number(star.value));
        });
    });
}


// Display selected star rating
function displayStarRating(rating) {
    const stars = document.querySelectorAll('input[name="rating"]');

    const ratingLabels = {
        1: "Very Poor",
        2: "Poor",
        3: "Average",
        4: "Good",
        5: "Excellent"
    };

    stars.forEach(star => {
        const starValue = Number(star.value);

        star.checked = starValue === rating;

        const label = document.querySelector(
            `label[for="${star.id}"]`
        );

        label.classList.toggle(
            "selected",
            starValue <= rating
        );
    });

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

        // Populate existing review information
        document.getElementById("reviewId").value =
            review.reviewId;

        document.getElementById("productName").value =
            review.productName;

        document.getElementById("reviewText").value =
            review.reviewText;

        // Display existing star rating
        displayStarRating(Number(review.rating));

        submitBtn.disabled = false;

    } catch (err) {
        console.error("Error retrieving review:", err);
        showMessage("Cannot connect to server.", "error");
    }
}


// Submit updated review
async function updateReview(event) {
    event.preventDefault();

    const token = localStorage.getItem("token");
    const reviewId = getReviewId();
    const submitBtn = document.getElementById("submitBtn");

    if (submitBtn.disabled) {
        return;
    }

    const selectedStar = document.querySelector(
        'input[name="rating"]:checked'
    );

    const rating = selectedStar
        ? Number(selectedStar.value)
        : null;

    const reviewText =
        document.getElementById("reviewText").value;

    submitBtn.disabled = true;
    submitBtn.textContent = "Updating...";

    let reviewUpdated = false;

    try {
        const res = await fetch(
            `/api/review/update/${encodeURIComponent(reviewId)}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    rating,
                    reviewText
                })
            }
        );

        if (res.status === 401) {
            logout();
            return;
        }

        const data = await res.json();

        if (!res.ok || !data.success) {
            showMessage(
                data.message || "Unable to update review.",
                "error"
            );
            return;
        }

        reviewUpdated = true;

        showMessage(
            data.message || "Review updated successfully.",
            "success"
        );

        setTimeout(() => {
            window.location.href = "/review/retrieve/all";
        }, 1000);

    } catch (err) {
        console.error("Error updating review:", err);
        showMessage("Cannot connect to server.", "error");

    } finally {
        if (!reviewUpdated) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Update Review";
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
