
// Retrieve and display all reviews belonging to the logged-in member

document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    loadReviews();
});

// Retrieve reviews from the backend API
async function loadReviews() {
    const token = localStorage.getItem("token");
    const reviewCount = document.getElementById("reviewCount");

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
            reviewCount.textContent = "Unable to load reviews";
            showMessage(data.message || "Unable to retrieve reviews.", "error");
            return;
        }

        displayReviews(data.reviews);

    } catch (err) {
        console.error("Error retrieving reviews:", err);
        reviewCount.textContent = "Unable to load reviews";
        showMessage("Cannot connect to server.", "error");
    }
}

// Display reviews on the HTML page
function displayReviews(reviews) {
    const reviewList = document.getElementById("reviewList");
    const reviewCount = document.getElementById("reviewCount");

    reviewList.replaceChildren();

    reviewCount.textContent =
        `${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}`;

    if (reviews.length === 0) {
        showMessage("You have not written any reviews yet.", "info");
        return;
    }

    for (const review of reviews) {
        const card = document.createElement("div");
        card.className = "review-card";

        const heading = document.createElement("h2");
        heading.textContent = `Review ID: ${review.reviewId}`;

        const product = document.createElement("p");
        product.textContent = `Product Name: ${review.productName}`;

        const rating = document.createElement("p");
        rating.className = "review-rating";
        rating.textContent =
            `Rating: ${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)} (${review.rating}/5)`;

        const reviewText = document.createElement("p");
        reviewText.textContent = `Review Text: ${review.reviewText}`;

        const updatedAt = document.createElement("p");
        updatedAt.className = "review-timestamp";
        updatedAt.textContent = `Last Updated: ${formatTimestamp(review.updatedAt)}`;

        const actions = document.createElement("div");
        actions.className = "review-actions";

        const updateButton = document.createElement("button");
        updateButton.className = "btn-update";
        updateButton.textContent = "Update";
        updateButton.addEventListener("click", () => {
            window.location.href = `/review/update?id=${review.reviewId}`;
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "btn-delete";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => {
            window.location.href = `/review/delete?id=${review.reviewId}`;
        });

        actions.append(updateButton, deleteButton);

        card.append(
            heading,
            product,
            rating,
            reviewText,
            updatedAt,
            actions
        );

        reviewList.appendChild(card);
    }
}

// Display messages
function showMessage(message, type) {
    const msgEl = document.getElementById("message");

    msgEl.textContent = message;
    msgEl.className = `message ${type}`;
}

// Log out the current member
function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("memberId");
    localStorage.removeItem("username");
    localStorage.removeItem("role");

    window.location.href = "/auth/login";
}
// =============================================================
// Format timestamps for user-friendly display
// =============================================================
function formatTimestamp(timestamp) {
    if (typeof timestamp !== "string" || !timestamp.trim()) {
        return "N/A";
    }

    const date = new Date(timestamp.replace(" ", "T"));

    if (Number.isNaN(date.getTime())) {
        return "N/A";
    }

    const formattedDate = date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

    const formattedTime = date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    });

    return `${formattedDate}, ${formattedTime}`;
}