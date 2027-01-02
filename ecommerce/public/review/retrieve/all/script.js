// Retrieve and display all reviews belonging to the logged-in member

// Initialise the My Reviews page after the HTML document has loaded.
document.addEventListener("DOMContentLoaded", () => {
    // Retrieve the JWT token to check whether the member is authenticated.
    const token = localStorage.getItem("token");

    // Redirect unauthenticated members to the login page.
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    // Display the currently logged-in member's username in the navbar.
    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    // Retrieve and display the authenticated member's reviews.
    loadReviews();
});

// Retrieve reviews from the backend API
// Retrieve all reviews belonging to the authenticated member
// through the review retrieval endpoint.
async function loadReviews() {
    // Retrieve the authentication token and review count element.
    const token = localStorage.getItem("token");
    const reviewCount = document.getElementById("reviewCount");

    try {
        // Send an authenticated GET request to retrieve the member's reviews.
        //
        // The backend obtains the member's identity from the JWT
        // and calls the PostgreSQL get_reviews function to retrieve
        // only reviews belonging to that member.
        const res = await fetch("/api/review/retrieve/all", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        // Redirect the member to the login page if authentication
        // or authorisation fails.
        if (res.status === 401 || res.status === 403) {
            logout();
            return;
        }

        // Parse the JSON response containing review records
        // or error information returned by the API.
        const data = await res.json();

        // Handle unsuccessful API responses and database validation errors.
        // Replace the loading indicator with an appropriate error message.
        if (!res.ok || !data.success) {
            reviewCount.textContent = "Unable to load reviews";
            showMessage(data.message || "Unable to retrieve reviews.", "error");
            return;
        }

        // Pass the retrieved review records to the rendering function.
        displayReviews(data.reviews);

    } catch (err) {
        // Handle unexpected errors during review retrieval,
        // such as network failures.
        console.error("Error retrieving reviews:", err);
        reviewCount.textContent = "Unable to load reviews";
        showMessage("Cannot connect to server.", "error");
    }
}

// Display reviews on the HTML page
// Dynamically generate individual review cards using the retrieved
// review records instead of hardcoding review information in HTML.
function displayReviews(reviews) {
    // Retrieve the containers for the review cards and review count.
    const reviewList = document.getElementById("reviewList");
    const reviewCount = document.getElementById("reviewCount");

    // Remove any previously displayed review cards to prevent
    // duplicate content when the review list is rendered again.
    reviewList.replaceChildren();

    // Display the total number of retrieved reviews.
    // Use the appropriate singular or plural description.
    reviewCount.textContent =
        `${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}`;

    // Handle members who have not written any reviews.
    // Display an informational message instead of empty review cards.
    if (reviews.length === 0) {
        showMessage("You have not written any reviews yet.", "info");
        return;
    }

    // Iterate through the retrieved review records and create
    // an individual review card for each record.
    //
    // Use DOM creation methods and textContent to display review data
    // without interpreting member-provided content as HTML or JavaScript.
    for (const review of reviews) {
        // Create the main container for the individual review card.
        const card = document.createElement("div");
        card.className = "review-card";

        // Display the unique review ID to identify the review record.
        const heading = document.createElement("h2");
        heading.textContent = `Review ID: ${review.reviewId}`;

        // Display the associated product name retrieved from the database.
        const product = document.createElement("p");
        product.textContent = `Product Name: ${review.productName}`;

        // Represent the numerical rating using filled and empty stars.
        // Include the numerical value to make the rating easier to interpret.
        const rating = document.createElement("p");
        rating.className = "review-rating";
        rating.textContent =
            `Rating: ${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)} (${review.rating}/5)`;

        // Display the review content using textContent so that
        // member-provided text is treated as plain text.
        const reviewText = document.createElement("p");
        reviewText.textContent = `Review Text: ${review.reviewText}`;

        // Display the last updated timestamp in a user-friendly format.
        // This allows members to identify when a review was last modified.
        const updatedAt = document.createElement("p");
        updatedAt.className = "review-timestamp";
        updatedAt.textContent = `Last Updated: ${formatTimestamp(review.updatedAt)}`;

        // Create a container for the review management buttons.
        const actions = document.createElement("div");
        actions.className = "review-actions";

        // Create the Update button for the current review.
        // Pass the unique review ID through the URL query parameter
        // so that the update page can retrieve the selected review.
        const updateButton = document.createElement("button");
        updateButton.className = "btn-update";
        updateButton.textContent = "Update";
        updateButton.addEventListener("click", () => {
            window.location.href = `/review/update?id=${review.reviewId}`;
        });

        // Create the Delete button for the current review.
        // Navigate to the dedicated deletion confirmation page
        // instead of immediately deleting the review.
        //
        // Pass the review ID through the URL query parameter
        // to identify the selected review.
        const deleteButton = document.createElement("button");
        deleteButton.className = "btn-delete";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => {
            window.location.href = `/review/delete?id=${review.reviewId}`;
        });

        // Add the Update and Delete buttons to the action container.
        actions.append(updateButton, deleteButton);

        // Assemble the individual review card by appending
        // the review details and management buttons in display order.
        card.append(
            heading,
            product,
            rating,
            reviewText,
            updatedAt,
            actions
        );

        // Append the completed review card to the review list container.
        reviewList.appendChild(card);
    }
}

// Display messages
// Provide a reusable function for displaying informational
// and error messages throughout the My Reviews page.
function showMessage(message, type) {
    const msgEl = document.getElementById("message");

    // Use textContent to display feedback safely without interpreting
    // the message as executable HTML or JavaScript.
    msgEl.textContent = message;

    // Apply the appropriate CSS class according to the message type.
    // Replacing the class name also removes the initial hidden class.
    msgEl.className = `message ${type}`;
}

// Log out the current member
function logout() {
    // Remove authentication and member information from localStorage.
    localStorage.removeItem("token");
    localStorage.removeItem("memberId");
    localStorage.removeItem("username");
    localStorage.removeItem("role");

    // Redirect the member to the login page after clearing session information.
    window.location.href = "/auth/login";
}
// =============================================================
// Format timestamps for user-friendly display
// =============================================================
// Convert retrieved database timestamps into a consistent,
// human-readable date and time format for the review interface.
function formatTimestamp(timestamp) {
    // Return a fallback value when the timestamp is missing,
    // empty or not provided as a string.
    if (typeof timestamp !== "string" || !timestamp.trim()) {
        return "N/A";
    }

    // Replace the space separating the date and time with "T"
    // to support parsing of database timestamp strings.
    const date = new Date(timestamp.replace(" ", "T"));

    // Check whether the timestamp was successfully parsed.
    // Return a fallback value instead of displaying an invalid date.
    if (Number.isNaN(date.getTime())) {
        return "N/A";
    }

    // Format the date using a day, abbreviated month and year.
    // Example: 3 Dec 2026.
    const formattedDate = date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

    // Format the time using a 12-hour clock with minutes
    // and an AM or PM indicator.
    // Example: 2:30 PM.
    const formattedTime = date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    });

    // Combine the formatted date and time into a single display value.
    return `${formattedDate}, ${formattedTime}`;
}