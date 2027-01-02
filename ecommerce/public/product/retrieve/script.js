let allProducts = [];

document.addEventListener("DOMContentLoaded", () => {
  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;

  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }
  loadProducts();
});

// =============================================================
// TODO: Implement this function to create a comment
// This function should:
// 1. Read the review ID and comment text from the form
// 2. Send a POST request to /api/comment/create
// 3. Display a success or error message
// =============================================================
function createComment(reviewId) {
  // Reuse the shared submission function to create a top-level comment.
  // A NULL parent comment ID indicates that this is not a reply.
  submitComment(reviewId, null);
}

// =============================================================
// TODO: Implement this function to delete a comment
// This function should:
// 1. Read the comment ID from the form
// 2. Send a DELETE request to /api/comment/delete
// 3. Display a success or error message
// =============================================================
function deleteComment(commentId) {
  // Locate the selected comment card using its unique comment ID.
  const commentCard = document.getElementById(`comment-${commentId}`);

  // Stop the operation if the selected comment card does not exist.
  if (!commentCard) {
    return;
  }

  // Retrieve the associated review ID for refreshing its comments
  // after the deletion has been completed.
  const reviewId = commentCard.dataset.reviewId;

  // Request confirmation before permanently deleting the comment.
  // Inform the member that associated nested replies will also be
  // deleted through the database's ON DELETE CASCADE constraint.
  const confirmed = window.confirm(
    "Are you sure you want to delete this comment? " +
      "All associated replies, including replies written " +
      "by other members, will also be permanently deleted.",
  );

  // Cancel the deletion if the member does not confirm.
  if (!confirmed) {
    return;
  }

  // Retrieve the authentication token and selected Delete button.
  const token = localStorage.getItem("token");
  const deleteButton = commentCard.querySelector(".delete-button");

  // Create a message area for deletion feedback
  const message = document.createElement("p");
  message.className = "comment-message";
  message.setAttribute("aria-live", "polite");

  // Disable the Delete button to prevent repeated deletion requests
  // while the current request is being processed.
  deleteButton.after(message);
  deleteButton.disabled = true;

  // Send an authenticated DELETE request containing the comment ID.
  // The backend and database function enforce comment ownership
  // before allowing the deletion.
  fetch("/api/comment/delete", {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      commentId,
    }),
  })
    .then(async (res) => {
      // Redirect the member to the login page if authentication fails.
      if (res.status === 401) {
        logout();
        return null;
      }

      // Parse the response and preserve the HTTP success status
      // for subsequent error handling.
      const data = await res.json();

      return {
        ok: res.ok,
        data,
      };
    })
    .then(async (result) => {
      // Stop processing if the member has been logged out.
      if (!result) {
        return;
      }

      const { ok, data } = result;

      // Display validation or deletion errors returned by the backend.
      if (!ok || !data.success) {
        message.textContent = data.message || "Unable to delete comment.";
        message.style.color = "red";
        return;
      }

      // Refresh comments belonging to the affected review
      const container = document.getElementById(`comments-${reviewId}`);

      if (container) {
        // Retrieve the updated comment hierarchy so that the deleted
        // comment and its associated replies are removed from the display.
        await loadComments(reviewId, container);

        // Display a success message after refreshing the comments.
        const successMessage = document.createElement("p");

        successMessage.className = "comment-message";
        successMessage.textContent = data.message;
        successMessage.style.color = "green";
        successMessage.setAttribute("aria-live", "polite");

        container.prepend(successMessage);
      }
    })
    .catch((error) => {
      // Handle unexpected errors such as network failures.
      console.error("Error deleting comment:", error);

      message.textContent = "Failed to delete comment. Please try again.";
      message.style.color = "red";
    })
    .finally(() => {
      // Re-enable the Delete button after the request has completed.
      deleteButton.disabled = false;
    });
}

async function loadProducts() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch("/api/product/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      allProducts = data.products;
      renderProducts(allProducts);
    } else {
      showError(data.message);
    }
  } catch (err) {
    showError("Failed to load products. Please try again.");
  }
}

function renderProducts(products) {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");

  countEl.textContent = `Showing ${products.length} product${products.length !== 1 ? "s" : ""}`;

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No products found</h3>
        <p>Try adjusting your search or filter.</p>
      </div>`;
    return;
  }

  grid.innerHTML = products
    .map((p) => {
      const stockClass =
        p.stockQuantity === 0 ? "out" : p.stockQuantity < 20 ? "low" : "";
      const stockLabel =
        p.stockQuantity === 0 ? "Out of Stock" : `${p.stockQuantity} in stock`;
      return `
      <div class="product-card">
        <div class="product-image-wrapper">
          <div class="product-image-placeholder">🍶</div>
          <span class="product-type-badge">${p.productType || "Bottle"}</span>
        </div>
        <div class="product-body">
          <div class="product-name">${p.name}</div>
          <div class="product-description">${p.description || "No description available."}</div>
          <div class="product-country">🌏 Made in ${p.country || "N/A"}</div>
          <div class="product-meta">
            <span class="product-price">S$${parseFloat(p.unitPrice).toFixed(2)}</span>
            <span class="product-stock ${stockClass}">${stockLabel}</span>
          </div>
          <button class="btn-review" onclick="goToReview(${p.id}, '${encodeURIComponent(p.name)}')">
            ✍️ Write a Review
          </button>
        </div>
      </div>`;
    })
    .join("");
}

function filterProducts() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const sort = document.getElementById("sortFilter").value;

  let filtered = allProducts.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search) ||
      (p.description && p.description.toLowerCase().includes(search));
    const matchCategory = !category || p.productType === category;
    return matchSearch && matchCategory;
  });

  if (sort === "price-asc") filtered.sort((a, b) => a.unitPrice - b.unitPrice);
  else if (sort === "price-desc")
    filtered.sort((a, b) => b.unitPrice - a.unitPrice);
  else if (sort === "name-asc")
    filtered.sort((a, b) => a.name.localeCompare(b.name));

  renderProducts(filtered);
}

function goToReview(productId, productName) {
  localStorage.setItem("selectedProductId", productId);
  localStorage.setItem("selectedProductName", decodeURIComponent(productName));
  window.location.href = "/review/create";
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}

function showError(msg) {
  const el = document.getElementById("message");
  el.textContent = msg;
  el.className = "message error";
}

// =============================================================
// Retrieve a single product and its associated reviews
// =============================================================
async function loadSingleProduct(productId) {
  // Retrieve the JWT token required for authenticated API requests.
  const token = localStorage.getItem("token");

  try {
    // Reuse the lecturer-provided product retrieval API to obtain
    // the selected product and its associated reviews.
    // This avoids modifying the existing product model or controller.
    const res = await fetch(`/api/product/retrieve/${productId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    // Redirect the member to the login page if authentication
    // or authorisation fails.
    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    // Parse the product and review information returned by the API.
    const data = await res.json();

    // Display an error if the selected product cannot be retrieved.
    if (!res.ok || !data.success) {
      showError(data.message || "Unable to retrieve product.");
      return;
    }

    // Log retrieved information for development and debugging.
    console.log("Selected product:", data.product);
    console.log("Product reviews:", data.reviews);

    // Display the selected product together with its associated reviews.
    renderSingleProduct(data.product, data.reviews);
  } catch (err) {
    // Handle unexpected errors during product retrieval.
    console.error("Error retrieving product:", err);
    showError("Failed to load product. Please try again.");
  }
}

// =============================================================
// Display a single product and its information
// =============================================================
function renderSingleProduct(product, reviews) {
  // Reuse the existing product grid and product count elements
  // without modifying the lecturer-provided HTML structure.
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");

  // Clear the existing product catalogue
  grid.replaceChildren();

  countEl.textContent = "Showing selected product";

  // Create product card
  const card = document.createElement("div");
  card.className = "product-card";
  card.style.gridColumn = "1 / -1";

  // Product information container
  const body = document.createElement("div");
  body.className = "product-body";

  // Use textContent when displaying retrieved product information
  // to prevent values from being interpreted as executable HTML.

  // Product name
  const name = document.createElement("h2");
  name.className = "product-name";
  name.textContent = product.name;

  // Product description
  const description = document.createElement("p");
  description.textContent = product.description;

  // Product price
  const price = document.createElement("p");
  price.className = "product-price";
  price.textContent = `S$${Number(product.unitPrice).toFixed(2)}`;

  // Product country
  const country = document.createElement("p");
  country.textContent = `Country: ${product.country}`;

  // Product type
  const type = document.createElement("p");
  type.textContent = `Product Type: ${product.productType}`;

  // Stock quantity
  const stock = document.createElement("p");
  stock.textContent = `Stock Quantity: ${product.stockQuantity}`;

  // Back to Products button
  const backButton = document.createElement("button");
  backButton.className = "btn-review";
  backButton.textContent = "← Back to Products";

  // Return to the original product catalogue without a product ID.
  backButton.addEventListener("click", () => {
    window.location.href = "/product/retrieve/";
  });

  // Append product information
  body.append(name, description, price, country, type, stock, backButton);

  card.appendChild(body);
  grid.appendChild(card);

  // Display all associated reviews below the selected product.
  renderProductReviews(reviews);
}

// =============================================================
// Display all reviews associated with the selected product
// =============================================================
function renderProductReviews(reviews) {
  const grid = document.getElementById("productGrid");

  // Create reviews section
  const reviewSection = document.createElement("div");
  reviewSection.className = "review-section";
  reviewSection.style.gridColumn = "1 / -1";

  // Reviews heading
  const heading = document.createElement("h2");
  heading.textContent = `Customer Reviews (${reviews.length})`;

  reviewSection.appendChild(heading);

  // Handle products without reviews
  if (reviews.length === 0) {
    const message = document.createElement("p");
    message.textContent = "No reviews for this product yet.";

    reviewSection.appendChild(message);
    grid.appendChild(reviewSection);
    return;
  }

  // Display each review
  reviews.forEach((review) => {
    const reviewCard = document.createElement("div");
    reviewCard.className = "review-card";

    // Review author
    const username = document.createElement("h3");
    username.textContent = review.memberUsername;

    // Review rating
    // Represent the numerical rating using filled and empty stars.
    const rating = document.createElement("p");
    rating.className = "review-rating";
    rating.textContent =
      "★".repeat(review.rating) +
      "☆".repeat(5 - review.rating) +
      ` (${review.rating}/5)`;

    // Review text
    // Display user-generated review content safely using textContent.
    const reviewText = document.createElement("p");
    reviewText.textContent = review.reviewText;

    // Append review information
    reviewCard.append(username, rating, reviewText);

    // Only members other than the review author
    // can create top-level comments
    // This frontend restriction improves usability, while the
    // database function independently enforces the business rule.
    const currentUsername = localStorage.getItem("username");
    if (currentUsername !== review.memberUsername) {
      const commentForm = renderCommentForm(review.id);
      reviewCard.appendChild(commentForm);
    }

    // Create comments container for this review
    // Assign a unique container ID to allow individual reviews
    // to be refreshed after comment creation or deletion.
    const commentsContainer = document.createElement("div");
    commentsContainer.className = "comments-section";
    commentsContainer.id = `comments-${review.id}`;

    // Store the review author's username for reply access control.
    commentsContainer.dataset.reviewAuthor = review.memberUsername;

    reviewCard.appendChild(commentsContainer);

    // Retrieve comments belonging to this review
    loadComments(review.id, commentsContainer);

    reviewSection.appendChild(reviewCard);
  });

  grid.appendChild(reviewSection);
}

// =============================================================
// Retrieve comments associated with a review
// =============================================================
async function loadComments(reviewId, container) {
  // Retrieve the JWT token for authenticated comment retrieval.
  const token = localStorage.getItem("token");

  container.textContent = "Loading comments...";

  try {
    // Retrieve all comments and nested replies associated with
    // the specified review through the comment API.
    const res = await fetch(`/api/comment/retrieve/${reviewId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    // Redirect the member to the login page if authentication fails.
    if (res.status === 401) {
      logout();
      return;
    }

    const data = await res.json();

    // Display API or database validation errors within the
    // affected review's comments container.
    if (!res.ok || !data.success) {
      container.textContent = data.message || "Unable to retrieve comments.";
      return;
    }

    console.log(`Comments for review ${reviewId}:`, data.comments);

    // Pass the retrieved comment records to the rendering function.
    renderComments(data.comments, container);
  } catch (err) {
    // Handle unexpected errors during comment retrieval.
    console.error("Error retrieving comments:", err);
    container.textContent = "Failed to load comments.";
  }
}

// =============================================================
// Display comments associated with a review
// =============================================================
function renderComments(comments, container) {
  // Remove previously displayed comments before rendering updated records.
  container.replaceChildren();

  // Comments heading
  // Display the total number of comments, including nested replies.
  const heading = document.createElement("h4");
  heading.textContent = `Comments (${comments.length})`;

  container.appendChild(heading);

  // Handle reviews without comments
  if (comments.length === 0) {
    const message = document.createElement("p");
    message.textContent = "No comments yet.";

    container.appendChild(message);
    return;
  }

  // Display top-level comments and their replies
  const commentsList = document.createElement("div");

  // Begin recursive rendering with a NULL parent ID to identify
  // top-level comments before displaying their nested replies.
renderCommentTree(
    comments,
    null,
    commentsList,
    container.dataset.reviewAuthor
);

container.appendChild(commentsList);

// Retrieve only the top-level comment cards.
// Initially display a maximum of three top-level comments.
const topLevelComments = Array.from(commentsList.children);
const visibleLimit = 3;

// Create an expandable section when more than three
// top-level comments are available.
if (topLevelComments.length > visibleLimit) {
    const remainingComments = topLevelComments.slice(visibleLimit);

    // Hide additional top-level comments using the existing hidden class.
    remainingComments.forEach(comment => {
        comment.classList.add("hidden");
    });

    // Create a button to show or hide the remaining comments.
    const toggleButton = document.createElement("button");

    toggleButton.type = "button";
    toggleButton.className = "toggle-replies-button";
    toggleButton.textContent =
        `Show more comments (${remainingComments.length})`;

    // Indicate the initial collapsed state for accessibility.
    toggleButton.setAttribute("aria-expanded", "false");

    let isExpanded = false;

    // Toggle comment visibility without making additional API requests.
    toggleButton.addEventListener("click", () => {
        isExpanded = !isExpanded;

        remainingComments.forEach(comment => {
            comment.classList.toggle("hidden", !isExpanded);
        });

        // Update the button label according to the current state.
        toggleButton.textContent = isExpanded
            ? "Show fewer comments"
            : `Show more comments (${remainingComments.length})`;

        // Synchronise the accessibility attribute with the visual state.
        toggleButton.setAttribute(
            "aria-expanded",
            String(isExpanded)
        );
    });

    container.appendChild(toggleButton);
}
}
// =============================================================
// Recursively display comments and nested replies
// =============================================================
function renderCommentTree(comments, parentId, container, reviewAuthor) {
  // Identify comments belonging to the current parent.
  // A NULL parent ID represents top-level comments.
  // A non-NULL parent ID represents replies to an existing comment.
  const children = comments.filter(
    (comment) => comment.parentCommentId === parentId,
  );

  children.forEach((comment) => {
    // Create individual comment card
    // Store the unique comment ID and associated review ID
    // to support reply creation, deletion and comment refreshing.
    const commentCard = document.createElement("div");
    commentCard.className = "comment-card";
    commentCard.id = `comment-${comment.commentId}`;
    commentCard.dataset.reviewId = comment.reviewId;

    // Comment author
    const username = document.createElement("strong");
    username.textContent = comment.memberUsername;

    // Comment content
    // Use textContent to safely display user-generated comment text.
    const text = document.createElement("p");
    text.textContent = comment.commentText;

    // Comment creation timestamp
    // Convert the retrieved timestamp into a user-friendly format.
    const date = document.createElement("small");
    date.className = "comment-date";
    date.textContent = formatTimestamp(comment.createdAt);

    commentCard.append(username, text, date);

    // Retrieve the currently logged-in member
    const currentUsername = localStorage.getItem("username");

    // Review author cannot reply to their own comment
    // This restriction applies to the author's own comments
    // within their own review.
    const cannotReply =
      currentUsername === reviewAuthor &&
      currentUsername === comment.memberUsername;

    // Display the Reply button only when the reply is permitted.
    // The database function independently validates reply permissions.
    if (!cannotReply) {
      const replyButton = document.createElement("button");

      replyButton.type = "button";
      replyButton.className = "reply-button";
      replyButton.textContent = "Reply";

      // Allow the member to open or close a reply form
      // associated with the selected parent comment.
      replyButton.addEventListener("click", () => {
        const existingForm = document.getElementById(
          `reply-form-${comment.commentId}`,
        );

        // Close the form if it is already open
        if (existingForm) {
          existingForm.remove();
          replyButton.textContent = "Reply";
          return;
        }

        // Create a reply form
        // Pass both the review ID and parent comment ID
        // to maintain the correct comment hierarchy.
        const replyForm = renderCommentForm(
          comment.reviewId,
          comment.commentId,
        );

        replyButton.after(replyForm);

        replyButton.textContent = "Cancel Reply";
      });

      commentCard.appendChild(replyButton);
    }

    // Only the comment owner can see the Delete button
    // Convert member IDs to numbers to ensure consistent comparison.
    const currentMemberId = Number(localStorage.getItem("memberId"));

    // This frontend restriction does not replace the ownership
    // validation performed by the database deletion function.
    if (currentMemberId === Number(comment.memberId)) {
      const deleteButton = document.createElement("button");

      deleteButton.type = "button";
      deleteButton.className = "delete-button";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", () => {
        deleteComment(comment.commentId);
      });

      commentCard.appendChild(deleteButton);
    }

    // Container for replies
    const repliesContainer = document.createElement("div");
    repliesContainer.className = "comment-replies";

    // Recursively display replies
    // Use the current comment ID as the parent ID for the next level.
    // Recursion continues until no further child comments are found,
    // allowing multiple levels of nested replies to be displayed.
    renderCommentTree(
      comments,
      comment.commentId,
      repliesContainer,
      reviewAuthor,
    );

    // Only create a reply visibility control when child replies exist.
    if (repliesContainer.children.length > 0) {
    // Count the immediate replies belonging to the current comment.
    const replyCount = repliesContainer.children.length;

    // Initially collapse nested replies to reduce visual clutter.
    repliesContainer.classList.add("hidden");

    const toggleButton = document.createElement("button");
    toggleButton.type = "button";
    toggleButton.className = "toggle-replies-button";
    toggleButton.textContent = `Show replies (${replyCount})`;
    toggleButton.setAttribute("aria-expanded", "false");

    // Expand or collapse the nested reply container without
    // retrieving the comment records from the API again.
    toggleButton.addEventListener("click", () => {
        const isCollapsed =
            repliesContainer.classList.toggle("hidden");

        // Update the button label to reflect the current visibility.
        toggleButton.textContent = isCollapsed
            ? `Show replies (${replyCount})`
            : `Hide replies (${replyCount})`;

        // Update the accessibility state of the expandable replies.
        toggleButton.setAttribute(
            "aria-expanded",
            String(!isCollapsed)
        );
    });

    commentCard.appendChild(toggleButton);
    commentCard.appendChild(repliesContainer);
}

    // Append the completed comment card and its nested replies
    // to the container belonging to the current hierarchy level.
    container.appendChild(commentCard);
  });
}

// =============================================================
// Create a reusable comment or reply form
// =============================================================
function renderCommentForm(reviewId, parentCommentId = null) {
  // Reuse a single form-generation function for both top-level
  // comments and replies to avoid duplicating form creation logic.
  const form = document.createElement("form");
  form.className = "comment-form";

  // Assign a unique form ID based on the review ID for top-level
  // comments or the parent comment ID for nested replies.
  form.id =
    parentCommentId === null
      ? `comment-form-${reviewId}`
      : `reply-form-${parentCommentId}`;

  // Form heading
  const heading = document.createElement("h4");

  heading.textContent =
    parentCommentId === null ? "Write a Comment" : "Write a Reply";

  // Comment input
  const input = document.createElement("textarea");

  input.className = "comment-input";
  input.rows = 3;
  input.required = true;

  // Display an appropriate placeholder based on the form type.
  input.placeholder =
    parentCommentId === null ? "Enter your comment..." : "Enter your reply...";

  // Provide an accessible label for the textarea.
  input.setAttribute("aria-label", input.placeholder);

  // Submit button
  const button = document.createElement("button");
  button.type = "submit";
  button.className = "comment-submit";

  button.textContent = parentCommentId === null ? "Post Comment" : "Post Reply";

  // Success or error message
  const message = document.createElement("p");
  message.className = "comment-message";

  // Allow assistive technologies to announce submission feedback.
  message.setAttribute("aria-live", "polite");

  // Handle form submission
  form.addEventListener("submit", (event) => {
    // Prevent the default form submission from reloading the page.
    event.preventDefault();

    // Select the appropriate submission function according to
    // whether the form creates a top-level comment or a reply.
    if (parentCommentId === null) {
      createComment(reviewId);
    } else {
      createReply(reviewId, parentCommentId);
    }
  });

  form.append(heading, input, button, message);

  return form;
}

// =============================================================
// Create a reply to an existing comment
// =============================================================
function createReply(reviewId, parentCommentId) {
  // Reuse the shared submission function with a parent comment ID
  // to associate the new reply with an existing comment.
  submitComment(reviewId, parentCommentId);
}

// =============================================================
// Submit a comment or nested reply
// =============================================================
function submitComment(reviewId, parentCommentId = null) {
  // Retrieve the JWT token required for authenticated comment creation.
  const token = localStorage.getItem("token");

  // Determine which form is being submitted based on the parent ID.
  const formId =
    parentCommentId === null
      ? `comment-form-${reviewId}`
      : `reply-form-${parentCommentId}`;

  const form = document.getElementById(formId);

  // Stop the submission if the associated form cannot be found.
  if (!form) {
    return;
  }

  // Retrieve the input, feedback message and submission button
  // belonging to the selected comment or reply form.
  const input = form.querySelector("textarea");
  const message = form.querySelector(".comment-message");
  const button = form.querySelector("button");

  // Remove leading and trailing whitespace before validation.
  const commentText = input.value.trim();

  // Validate comment text
  // Reject empty or whitespace-only content before sending the request.
  // The database function independently validates the comment content.
  if (!commentText) {
    message.textContent = "Comment text cannot be empty.";
    message.style.color = "#dc2626";
    return;
  }

  // Prevent repeated submissions while the request is being processed.
  button.disabled = true;
  message.textContent = "Posting comment...";

  // Send an authenticated POST request to create a comment or reply.
  // The parent comment ID determines whether the new record is
  // a top-level comment or a nested reply.
  //
  // The backend obtains the authenticated member identity from the JWT.
  // The database function validates member existence, review existence,
  // comment content, parent comment association and reply permissions.
  fetch("/api/comment/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      reviewId,
      commentText,
      parentCommentId,
    }),
  })
    .then((res) => {
      // Redirect the member to the login page if authentication fails.
      if (res.status === 401) {
        logout();
        return null;
      }

      // Parse the JSON response and retain the HTTP success status.
      return res.json().then((data) => ({
        ok: res.ok,
        data,
      }));
    })
    .then((result) => {
      // Stop processing if the member has been logged out.
      if (!result) {
        return;
      }

      const { ok, data } = result;

      // Display API or database validation errors within the form.
      if (!ok || !data.success) {
        message.textContent = data.message || "Unable to create comment.";

        message.style.color = "#dc2626";
        return;
      }

      // Clear the input after a successful submission.
      input.value = "";

      // Display the success message returned by the backend.
      message.textContent = data.message;
      message.style.color = "#16a34a";

      // Locate the comments container belonging to the affected review.
      const container = document.getElementById(`comments-${reviewId}`);

      if (container) {
        // Retrieve and render the updated comment hierarchy
        // without reloading the entire product page.
        return loadComments(reviewId, container).then(() => {
          if (parentCommentId !== null) {
            // Refreshing the comments removes the original reply form.
            // Create a separate success message so that reply feedback
            // remains visible after the comment hierarchy is rendered.
            const successMessage = document.createElement("p");

            successMessage.className = "comment-message";
            successMessage.style.color = "#16a34a";
            successMessage.textContent = "Reply created successfully.";

            successMessage.setAttribute("aria-live", "polite");

            container.prepend(successMessage);
          }
        });
      }
    })
    .catch((err) => {
      // Handle unexpected errors during comment submission.
      console.error("Error creating comment:", err);

      message.textContent = "Failed to create comment.";
      message.style.color = "#dc2626";
    })
    .finally(() => {
      // Re-enable the submission button after the request completes.
      button.disabled = false;
    });
}

// =============================================================
// Navigate to the selected product and its reviews
// =============================================================
function goToProduct(productId) {
  // Reuse the existing product retrieval page with a query parameter
  // to identify the selected product.
  // Encode the product ID before inserting it into the URL.
  window.location.href = `/product/retrieve/?id=${encodeURIComponent(productId)}`;
}

// =============================================================
// Add navigation buttons to existing product cards
// =============================================================
function addProductNavigationButtons() {
  // Extend the lecturer-provided product cards dynamically
  // without modifying the original renderProducts() function.
  const grid = document.getElementById("productGrid");

  const productCards = grid.querySelectorAll(".product-card");

  productCards.forEach((card) => {
    // Prevent duplicate navigation buttons
    if (card.querySelector(".btn-view-product")) {
      return;
    }

    // Locate the existing Write a Review button containing
    // the product ID in its onclick attribute.
    const reviewButton = card.querySelector(".btn-review[onclick]");

    // Skip cards that do not contain the expected review button.
    if (!reviewButton) {
      return;
    }

    // Retrieve product ID from existing review button
    const action = reviewButton.getAttribute("onclick");

    // Extract the numerical product ID from the existing
    // goToReview() function call using a regular expression.
    const match = action.match(/goToReview\((\d+),/);

    // Skip the card if a valid product ID cannot be extracted.
    if (!match) {
      return;
    }

    const productId = Number(match[1]);

    // Create navigation button
    const viewButton = document.createElement("button");

    viewButton.type = "button";
    viewButton.className = "btn-view-product";
    viewButton.textContent = "View Product & Reviews";

    // Navigate to the selected product when the button is clicked.
    viewButton.addEventListener("click", () => {
      goToProduct(productId);
    });

    // Insert the new navigation button after the existing review button.
    reviewButton.after(viewButton);
  });
}

// =============================================================
// Detect changes to the product catalogue
// =============================================================
function observeProductCatalogue() {
  const grid = document.getElementById("productGrid");

  // Use a MutationObserver to detect when the lecturer-provided
  // catalogue functions replace or regenerate product cards.
  // This ensures navigation buttons are restored after searching,
  // filtering or sorting the product catalogue.
  const observer = new MutationObserver(() => {
    addProductNavigationButtons();
  });

  // Observe changes to the direct child elements of the product grid.
  observer.observe(grid, {
    childList: true,
  });

  // Add navigation buttons to any product cards already displayed.
  addProductNavigationButtons();
}

// =============================================================
// Initialise additional product navigation functionality
// =============================================================
document.addEventListener("DOMContentLoaded", () => {
  // Use a separate event listener to extend the existing page
  // without modifying the lecturer-provided initialisation logic.
  const token = localStorage.getItem("token");

  // Do not initialise additional functionality for unauthenticated users.
  if (!token) {
    return;
  }

  // Read the product ID from the URL query parameters.
  // The same page supports both catalogue and single-product views.
  const params = new URLSearchParams(window.location.search);
  const productId = params.get("id");

  // Normal product catalogue
  // If no product ID is provided, retain the existing catalogue
  // and add navigation buttons to the product cards.
  if (productId === null) {
    observeProductCatalogue();
    return;
  }

  // Wait for the lecturer's catalogue loading to finish
  // This prevents the original asynchronous catalogue request
  // from overwriting the selected product details.
  const grid = document.getElementById("productGrid");
  const message = document.getElementById("message");
  const filterBar = document.querySelector(".filter-bar");

  // Hide catalogue-specific search and filter controls.
  if (filterBar) {
    filterBar.style.display = "none";
  }

  // Temporarily hide the catalogue while waiting for its initial
  // retrieval to complete.
  grid.style.visibility = "hidden";

  // Detect completion of the original catalogue request through
  // changes to the product grid or feedback message.
  const observer = new MutationObserver(() => {
    // Stop observing before displaying the selected product
    observer.disconnect();

    grid.style.visibility = "";

    // Initialise the selected product after the original
    // catalogue request has updated the page.
    initialiseSingleProduct(productId);
  });

  observer.observe(grid, {
    childList: true,
  });

  // Also handle failure of the original catalogue request
  observer.observe(message, {
    childList: true,
    characterData: true,
    subtree: true,
  });
});

// =============================================================
// Initialise the selected product page
// =============================================================
function initialiseSingleProduct(productId) {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");
  const filterBar = document.querySelector(".filter-bar");

  // Hide catalogue search and filter controls
  if (filterBar) {
    filterBar.style.display = "none";
  }

  // Remove existing catalogue cards before displaying product details.
  grid.replaceChildren();

  // Validate product ID
  const id = Number(productId);

  // Ensure the supplied product ID contains only digits
  // and represents a positive, safe integer.
  // Invalid IDs are rejected before making an API request.
  if (!/^\d+$/.test(productId) || !Number.isSafeInteger(id) || id <= 0) {
    countEl.textContent = "Invalid product";
    showError("Invalid product ID.");
    return;
  }

  countEl.textContent = "Loading selected product...";

  // Retrieve the validated product and its associated reviews.
  loadSingleProduct(id);
}

// =============================================================
// Format timestamps for user-friendly display
// =============================================================
function formatTimestamp(timestamp) {
    // Return a fallback value when the timestamp is missing,
    // empty or not provided as a string.
    if (typeof timestamp !== "string" || !timestamp.trim()) {
        return "N/A";
    }

    // Replace the date and time separator with T to support
    // parsing of PostgreSQL timestamp strings in JavaScript.
    const date = new Date(timestamp.replace(" ", "T"));

    // Handle invalid timestamps gracefully.
    if (Number.isNaN(date.getTime())) {
        return "N/A";
    }

    // Format the date using day, abbreviated month and year.
    const formattedDate = date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

    // Format the time using a 12-hour clock with AM or PM.
    const formattedTime = date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true
    });

    // Combine the formatted date and time for display.
    return `${formattedDate}, ${formattedTime}`;
}