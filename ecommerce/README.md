
# HydroMax Shop – Database Systems CA1

## Project Information

| Information | Details |
|---|---|
| Student Name | La Min Po Po |
| Module | ST0525 Database Systems |
| Assignment | CA1 Individual Project |
| Academic Year | AY2026/2027 Semester 2 |
| Institution | Singapore Polytechnic |
| GitHub Username | LaMinPoPo |

---

## 1. Project Overview

HydroMax Shop is an e-commerce web application that specializes in selling different types of water bottles.

This project extends the existing HydroMax Shop application by implementing database-driven features for product review management, hierarchical comment management and administrator sales analysis.

The main objective of this project is to demonstrate the practical application of relational database design, PostgreSQL user-defined functions, data integrity, SQL operations and full-stack application development.

The application integrates PostgreSQL with a Node.js and Express.js backend and an HTML, CSS and JavaScript frontend.

### Project Objectives

- Design additional relational database entities without modifying the schema of the five existing tables.
- Implement PostgreSQL functions for review and comment management.
- Enforce business rules and data integrity at the database level.
- Support hierarchical comments and multiple levels of nested replies.
- Implement summarized sales data using joins, filtering, grouping, aggregation and sorting.
- Integrate database functions with backend APIs and frontend interfaces.
- Implement authentication, authorization and appropriate error handling.
- Maintain a structured development workflow using Git and GitHub.

---

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| PostgreSQL | Relational database management |
| PL/pgSQL | Database functions and business logic |
| Node.js | Backend runtime environment |
| Express.js | Web server and REST API development |
| JavaScript | Frontend functionality and API integration |
| HTML5 | Web page structure |
| CSS3 | User interface styling |
| JWT | Authentication and authorization |
| pgAdmin 4 | Database administration and testing |
| Git | Version control |
| GitHub | Source code management |
| Lucidchart | Entity Relationship Diagram design |
| Visual Studio Code | Application development |

---

## 3. Implemented Features

### 3.1 Review Management

Authenticated members can create, retrieve, update and delete their product reviews.

#### Create Review

- Retrieve eligible completed purchases belonging to the authenticated member.
- Allow members to select a purchased product.
- Provide an interactive five-star rating interface.
- Allow members to enter review content.
- Prevent reviews for incomplete or cancelled orders.
- Prevent members from reviewing purchases belonging to another member.
- Prevent duplicate reviews for the same purchase.
- Allow separate reviews when the same product is purchased through different order items.
- Display appropriate success and error messages.

#### Retrieve Reviews

- Display reviews belonging to the authenticated member.
- Display product names, ratings and review content.
- Display formatted last updated timestamps.
- Provide controls for updating and deleting reviews.

#### Update Review

- Retrieve existing review information.
- Prefill the update form with the current rating and review content.
- Allow members to modify their rating and review text.
- Prevent members from updating reviews belonging to other members.
- Automatically update the last modified timestamp.

#### Delete Review

- Display a confirmation page before deletion.
- Allow members to delete only their own reviews.
- Automatically delete associated comments and nested replies through referential actions.
- Refresh the review information following successful deletion.

### 3.2 Comment Management

The existing product retrieval page was extended to support multiple product reviews and hierarchical discussions.

#### Create Comments

- Allow authenticated members to comment on another member's review.
- Prevent review authors from creating top-level comments on their own reviews.
- Validate comment content before insertion.
- Display appropriate feedback following comment submission.

#### Nested Replies

- Allow members to reply to existing comments.
- Allow review authors to reply to comments created by other members on their reviews.
- Prevent review authors from replying to their own comments on their own reviews.
- Support multiple levels of nested replies.
- Ensure parent comments belong to the same review.

#### Retrieve Comments

- Retrieve comments associated with individual reviews.
- Use a recursive Common Table Expression (CTE) to retrieve hierarchical comment structures.
- Retrieve comment authors, parent comment IDs, timestamps and nesting depths.
- Recursively render comments and replies in the frontend.

#### Delete Comments

- Allow members to delete only their own comments.
- Display a confirmation prompt before deletion.
- Automatically delete descendant replies through ON DELETE CASCADE.
- Refresh the associated comment section after successful deletion.

Comment editing is not implemented because it is not part of the specified assignment requirements.

### 3.3 Administrator Sales Dashboard

The administrator dashboard provides summarized sales information for business analysis.

#### Filtering Options

Administrators can filter sales records using:

- Start date
- End date
- Product type
- Customer gender
- Order status

Multiple filtering conditions can be applied simultaneously.

#### Sorting Options

The dashboard supports sorting by:

- Order date
- Total amount
- Customer name
- Order status

#### Summary Statistics

The dashboard displays four aggregated business statistics:

| Statistic | Description |
|---|---|
| Total Orders | Number of distinct matching sales orders |
| Total Revenue | Total sales amount from completed orders |
| Average Order Value | Completed sales revenue divided by the number of distinct completed orders |
| Total Customers | Number of distinct matching customers |

#### SQL Operations

The sales summary function collectively implements:

- INNER JOIN
- WHERE
- GROUP BY
- ORDER BY
- SUM
- COUNT DISTINCT
- FILTER
- COALESCE
- NULLIF
- ROUND
- CASE expressions
- Common Table Expressions
- JSONB functions

All sales calculations are performed at the database level rather than independently calculated in the frontend.

#### CSV Export

Administrators can export the currently retrieved sales records into a CSV file for external analysis.

The export functionality includes:

- Exporting filtered and sorted sales records.
- Escaping special characters in CSV fields.
- Handling commas and quotation marks.
- Protection against common spreadsheet formula injection patterns.
- UTF-8 encoding compatibility.
- Preventing the export of stale or unavailable sales records.

---

## 4. Database Design

The original application contains five existing database tables.

### 4.1 Existing Entities

| Entity | Description |
|---|---|
| member_role | Stores member role information |
| member | Stores registered member information |
| product | Stores product information |
| sale_order | Stores customer sales orders |
| sale_order_item | Stores products associated with sales orders |

The schema of these five existing tables was retained.

### 4.2 Additional Entities

Two additional entities were designed and implemented.

#### review

Stores product reviews associated with individual completed purchases.

| Attribute | Description |
|---|---|
| id | Primary key |
| member_id | Foreign key referencing the review author |
| product_id | Foreign key referencing the reviewed product |
| sale_order_item_id | Foreign key referencing the associated purchase |
| rating | Product rating between 1 and 5 |
| review_text | Review content |
| created_at | Review creation timestamp |
| updated_at | Review modification timestamp |

#### review_comment

Stores comments and nested replies associated with product reviews.

| Attribute | Description |
|---|---|
| id | Primary key |
| review_id | Foreign key referencing the associated review |
| member_id | Foreign key referencing the comment author |
| parent_comment_id | Self-referencing foreign key for nested replies |
| comment_text | Comment content |
| created_at | Comment creation timestamp |

### 4.3 Entity Relationships

The additional entities establish the following relationships:

- One member can create multiple reviews.
- One product can receive multiple reviews.
- One sales order item can have zero or one review.
- One review can contain multiple comments.
- One member can create multiple comments.
- One comment can contain multiple child comments.
- A top-level comment does not have a parent comment.

### 4.4 Database Constraints

The additional entities implement the following database constraints:

- PRIMARY KEY
- FOREIGN KEY
- NOT NULL
- UNIQUE
- CHECK
- DEFAULT
- ON DELETE CASCADE

Identity columns are used to automatically generate primary key values.

A UNIQUE constraint on sale_order_item_id ensures that each individual purchase can only be reviewed once.

A CHECK constraint ensures that review ratings remain between 1 and 5.

Foreign key constraints maintain referential integrity between related entities.

### 4.5 Purchase-Based Review Design

The review entity references sale_order_item_id instead of restricting each member to one review per product.

For example, if a member purchases the same product through two separate order items, the member can submit one review for each eligible purchase.

This design satisfies the requirement that repeated purchases of the same product may receive separate reviews.

The member_id and product_id attributes are retained to support review ownership checks and integration with the existing product retrieval functionality.

Their consistency with the associated purchase is enforced by the create_review() database function.

### 4.6 Hierarchical Comment Design

The review_comment table contains a nullable self-referencing foreign key named parent_comment_id.

A NULL parent_comment_id represents a top-level comment.

A non-NULL parent_comment_id represents a reply to another comment.

Example hierarchy:

    Review
    ├── Comment A
    │   ├── Reply A1
    │   │   └── Reply A1.1
    │   └── Reply A2
    └── Comment B
        └── Reply B1

This recursive relationship supports multiple levels of nested replies without requiring separate tables for different reply levels.

The ON DELETE CASCADE referential action automatically removes descendant replies when their parent comment is deleted.

---

## 5. Database Functions

All database functions were implemented using PostgreSQL and PL/pgSQL.

The database functions centralize business logic and ensure that validation is performed independently of frontend restrictions.

### 5.1 Review Functions

| Function | Purpose |
|---|---|
| create_review() | Validates an eligible purchase and creates a review |
| get_reviews() | Retrieves reviews belonging to a specified member |
| update_review() | Updates the rating and content of an owned review |
| delete_review() | Deletes an owned review and its associated comments |
| get_eligible_purchases() | Retrieves completed purchases that have not been reviewed |

### 5.2 Comment Functions

| Function | Purpose |
|---|---|
| create_comment() | Creates a top-level comment or nested reply |
| get_comments() | Recursively retrieves comments and nested replies |
| delete_comment() | Deletes an owned comment and its descendant replies |

### 5.3 Administrator Function

| Function | Purpose |
|---|---|
| get_sale_order_summary() | Retrieves filtered, grouped and sorted sales records together with aggregated summary statistics |

### 5.4 Database Implementation Files

| File | Description |
|---|---|
| [01_review_comment_tables.sql](database/01_review_comment_tables.sql) | Additional database entities and constraints |
| [02_review_functions.sql](database/02_review_functions.sql) | Review management functions |
| [03_comment_functions.sql](database/03_comment_functions.sql) | Comment management functions |
| [04_admin_dashboard.sql](database/04_admin_dashboard.sql) | Summarized sales data function |

---

## 6. Application Architecture

The application follows a layered architecture that separates presentation, request processing, database access and business logic.

    Frontend (HTML, CSS, JavaScript)
                |
                v
    Express API Routes
                |
                v
    Authentication and Authorization Middleware
                |
                v
    Controllers
                |
                v
    Models
                |
                v
    PostgreSQL Database Functions
                |
                v
    Relational Database Tables

### Layer Responsibilities

| Layer | Responsibility |
|---|---|
| Frontend | Collects user input, sends API requests and displays results |
| Routes | Defines API endpoints and HTTP methods |
| Middleware | Verifies authentication and access permissions |
| Controllers | Processes requests, invokes models and handles responses |
| Models | Executes parameterized database queries |
| Database functions | Enforces business rules and performs data processing |
| Database tables | Stores application data and maintains integrity |

This separation of concerns improves code readability, modularity and maintainability.

---

## 7. Backend Implementation

### 7.1 Review Management

| File | Responsibility |
|---|---|
| [reviewModel.js](models/reviewModel.js) | Executes review management database functions |
| [reviewController.js](controllers/reviewController.js) | Processes review requests and handles responses |
| [reviews.js](routes/reviews.js) | Defines review management API routes |

### 7.2 Comment Management

| File | Responsibility |
|---|---|
| [commentModel.js](models/commentModel.js) | Executes comment management database functions |
| [commentController.js](controllers/commentController.js) | Processes comment requests and handles responses |
| [comments.js](routes/comments.js) | Defines comment management API routes |

### 7.3 Administrator Dashboard

| File | Responsibility |
|---|---|
| [adminModel.js](models/adminModel.js) | Executes the summarized sales data function |
| [adminController.js](controllers/adminController.js) | Processes filtering parameters and validation errors |
| [admin.js](routes/admin.js) | Defines administrator-protected API routes |

### 7.4 Application Entry Point

[app.js](app.js) registers application routes and integrates the backend components with the existing Express application.

The model layer uses parameterized SQL queries to execute database functions without directly concatenating user-supplied values into SQL statements.

---

## 8. Frontend Implementation

### 8.1 Application Pages

| Page | URL | Purpose |
|---|---|---|
| Login | /auth/login/ | Member authentication |
| Register | /auth/register/ | Member registration |
| Product Catalogue | /product/retrieve/ | Browse available products |
| Single Product | /product/retrieve/?id=1 | Display product details, reviews and comments |
| Create Review | /review/create/ | Submit a product review |
| My Reviews | /review/retrieve/all/ | Retrieve personal reviews |
| Update Review | /review/update/ | Modify an existing review |
| Delete Review | /review/delete/ | Confirm review deletion |
| Sales Dashboard | /admin/dashboard/salesOrderSummary/ | Administrator sales analysis |

The update and delete pages receive the selected review information through the application navigation workflow.

### 8.2 Review Management Frontend

The review management interfaces are organized into dedicated directories.

- [Create Review](public/review/create/)
- [My Reviews](public/review/retrieve/all/)
- [Update Review](public/review/update/)
- [Delete Review](public/review/delete/)

Each directory contains the relevant HTML, JavaScript and CSS files.

### 8.3 Comment Management Frontend

The existing product retrieval page was extended to support product reviews, comments and nested replies.

Relevant files:

- [Product retrieval HTML](public/product/retrieve/index.html)
- [Product retrieval JavaScript](public/product/retrieve/script.js)
- [Product retrieval CSS](public/product/retrieve/style.css)

The implementation uses asynchronous API requests and recursive JavaScript rendering to display hierarchical discussions.

### 8.4 Administrator Dashboard Frontend

The provided administrator dashboard interface was reused, and the missing JavaScript functionality was implemented.

Relevant files:

- [Dashboard HTML](public/admin/dashboard/salesOrderSummary/index.html)
- [Dashboard JavaScript](public/admin/dashboard/salesOrderSummary/script.js)
- [Dashboard CSS](public/admin/dashboard/salesOrderSummary/style.css)

The dashboard retrieves detailed sales records and aggregated statistics from the backend and displays the results dynamically.

---

## 9. Additional User Interface Enhancements

### 9.1 Interactive Star Rating

An interactive five-star rating interface was implemented for review creation and modification.

This provides a more intuitive method of selecting product ratings.

### 9.2 Collapsible Nested Replies

Nested replies are initially collapsed to reduce visual clutter.

Users can expand or collapse replies using visibility controls.

The interface displays the number of immediate replies associated with a comment.

### 9.3 Show More and Show Fewer Comments

The comment section initially displays up to three top-level comments.

Additional comments can be displayed using the Show More Comments button and hidden using the Show Fewer Comments button.

This improves readability when reviews contain lengthy discussions.

This feature controls frontend visibility rather than implementing database pagination.

### 9.4 Standardized Timestamp Formatting

Review and comment timestamps are formatted into a consistent and readable representation.

Before:

    2026-12-26 23:15:00.123456

After:

    26 Dec 2026, 11:15 PM

A reusable formatting function handles timestamp conversion and displays N/A when a timestamp is unavailable or invalid.

### 9.5 Dynamic Interface Updates

Comment sections are refreshed after successful comment creation and deletion.

The administrator dashboard dynamically updates its sales table and summary statistics when different filtering conditions are applied.

### 9.6 Consistent Styling

Existing application styling was reused where appropriate.

Additional CSS classes were introduced to support review forms, comment cards, nested replies and visibility controls.

---

## 10. Security and Data Integrity

### 10.1 Authentication

Protected API requests require a valid JSON Web Token.

The existing authentication middleware verifies the token before allowing access to protected functionality.

### 10.2 Authorization

Administrator API routes are protected using authentication and administrator authorization middleware.

Ordinary members are prevented from accessing administrative sales data.

### 10.3 Ownership Validation

Database functions enforce ownership validation for:

- Review modification
- Review deletion
- Comment deletion

Authenticated member identities are used to perform ownership checks.

Frontend visibility restrictions are not relied upon as the sole security mechanism.

### 10.4 SQL Injection Prevention

Parameterized SQL queries are used when invoking PostgreSQL functions.

User-supplied values are passed separately from the SQL statement structure, reducing SQL injection risks.

### 10.5 Safe Frontend Rendering

User-generated review and comment content is rendered using safe DOM operations such as textContent.

This reduces the risk of user-generated content being interpreted as executable HTML in the implemented rendering functions.

### 10.6 Database-Level Validation

Database functions validate:

- Member existence
- Review existence
- Purchase existence
- Purchase ownership
- Completed order status
- Duplicate review submissions
- Rating ranges
- Empty review content
- Empty comment content
- Parent comment existence
- Parent comment relationships
- Comment ownership
- Sales filtering parameters
- Sales sorting parameters

Meaningful database exceptions are returned when invalid operations are attempted.

### 10.7 Environment Configuration

Database credentials and JWT configuration are stored in a local .env file.

The .gitignore configuration excludes local environment files, installed dependencies and log files from subsequent commits.

Actual credentials and JWT secrets should not be committed to the repository.

---

## 11. Project Directory Structure

    ecommerce/
    |
    |-- config/
    |   `-- database.js
    |
    |-- controllers/
    |   |-- adminController.js
    |   |-- authController.js
    |   |-- commentController.js
    |   |-- productController.js
    |   `-- reviewController.js
    |
    |-- database/
    |   |-- 01_review_comment_tables.sql
    |   |-- 02_review_functions.sql
    |   |-- 03_comment_functions.sql
    |   `-- 04_admin_dashboard.sql
    |
    |-- models/
    |   |-- adminModel.js
    |   |-- authModel.js
    |   |-- commentModel.js
    |   |-- productModel.js
    |   `-- reviewModel.js
    |
    |-- routes/
    |   |-- admin.js
    |   |-- auth.js
    |   |-- comments.js
    |   |-- products.js
    |   `-- reviews.js
    |
    |-- public/
    |   |-- admin/
    |   |   `-- dashboard/
    |   |       `-- salesOrderSummary/
    |   |
    |   |-- auth/
    |   |
    |   |-- product/
    |   |   `-- retrieve/
    |   |
    |   `-- review/
    |       |-- create/
    |       |-- delete/
    |       |-- retrieve/
    |       |   `-- all/
    |       `-- update/
    |
    |-- CreateDbTable.sql
    |-- SeedData.sql
    |-- app.js
    |-- package.json
    |-- .gitignore
    `-- README.md

The directory structure above highlights the main files and directories relevant to the assignment.

---

## 12. Installation and Setup

### 12.1 Prerequisites

Ensure that the following software is installed:

- Node.js
- npm
- PostgreSQL
- pgAdmin 4
- Git

### 12.2 Clone the Repository

```bash
git clone https://github.com/LaMinPoPo/DBS-CA1-ay2627s2.git
```

Navigate to the application directory:

```bash
cd DBS-CA1-ay2627s2/ecommerce
```

### 12.3 Install Dependencies

```bash
npm install
```

### 12.4 Configure the Database

Create a PostgreSQL database named:

```text
ecommerce
```

Restore the supplied completed database backup using pgAdmin.

Alternatively, when setting up the database from the original assignment files, initialize the five provided tables and seed data before executing the additional SQL implementation files.

Execute the additional SQL files in the following order:

```text
1. database/01_review_comment_tables.sql
2. database/02_review_functions.sql
3. database/03_comment_functions.sql
4. database/04_admin_dashboard.sql
```

Do not execute the table creation or seed scripts again if the completed database backup has already restored the corresponding tables, data and functions.

### 12.5 Configure Environment Variables

Create a .env file inside the ecommerce directory.

```env
PORT=3000

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_database_password
DB_NAME=ecommerce

JWT_SECRET=your_secure_random_jwt_secret
JWT_EXPIRES_IN=24h
```

Replace the placeholder values with the appropriate local database credentials and a secure JWT secret.

Do not commit the .env file to GitHub.

### 12.6 Start the Application

```bash
npm start
```

Open the application in a web browser:

```text
http://localhost:3000
```

Login page:

```text
http://localhost:3000/auth/login/
```

Administrator sales dashboard:

```text
http://localhost:3000/admin/dashboard/salesOrderSummary/
```

A valid administrator account is required to retrieve administrative sales information.

---

## 13. Business Rules and Design Assumptions

### Review Management

- Only authenticated members can submit reviews.
- Only completed purchases are eligible for reviews.
- Each sales order item can receive a maximum of one review.
- Separate purchases of the same product may receive separate reviews.
- Review ratings must be between 1 and 5.
- Review content cannot be empty.
- Members can modify or delete only their own reviews.
- Deleting a review removes its associated comments.

### Comment Management

- Members cannot create top-level comments on their own reviews.
- Review authors can reply to comments created by other members.
- Review authors cannot reply to their own comments on their own reviews.
- Comments must contain non-empty content.
- Parent comments must belong to the same review.
- Members can directly delete only their own comments.
- Deleting a parent comment automatically deletes its descendant replies.
- Comment modification is not supported.

### Sales Summary

- Only completed orders contribute to total revenue.
- Average order value is calculated using completed orders.
- Distinct order IDs are used to prevent duplicate order counting.
- Distinct member IDs are used to prevent duplicate customer counting.
- Orders without associated order items are excluded.
- Multiple order items containing the same product within an order are grouped together.
- Current product unit prices are used because historical purchase prices are not stored in the existing schema.
- Date filtering includes the entire selected start and end dates.
- Product-filtered revenue represents matching product records rather than the entire order basket.
- Empty result sets return zero-valued summary statistics.

---

## 14. Testing

Testing was conducted using pgAdmin and the web application to verify database functions, business rules, application integration and error handling.

### 14.1 Review Management Testing

| Test Scenario | Expected Result |
|---|---|
| Create review for an eligible completed purchase | Review created successfully |
| Review separate purchases of the same product | Separate reviews created |
| Review an already reviewed purchase | Request rejected |
| Review an incomplete order | Request rejected |
| Review another member's purchase | Request rejected |
| Submit an invalid rating | Request rejected |
| Submit empty review content | Request rejected |
| Retrieve personal reviews | Member-specific reviews displayed |
| Update an owned review | Review updated successfully |
| Update another member's review | Request rejected |
| Delete an owned review | Review deleted successfully |
| Delete another member's review | Request rejected |

### 14.2 Comment Management Testing

| Test Scenario | Expected Result |
|---|---|
| Comment on another member's review | Comment created successfully |
| Comment directly on own review | Request rejected |
| Reply to another member's comment | Reply created successfully |
| Create multiple levels of nested replies | Hierarchical replies displayed |
| Submit empty comment content | Request rejected |
| Reply to a nonexistent comment | Request rejected |
| Use a parent comment from another review | Request rejected |
| Retrieve hierarchical comments | Correct parent-child structure returned |
| Delete an owned comment | Comment deleted successfully |
| Delete another member's comment | Request rejected |
| Delete a parent comment | Descendant replies removed automatically |

### 14.3 Administrator Dashboard Testing

| Test Scenario | Expected Result |
|---|---|
| Retrieve all sales records | Sales records and statistics displayed |
| Filter by date range | Matching records displayed |
| Filter by product type | Matching product records displayed |
| Filter by gender | Matching customer records displayed |
| Filter by order status | Matching order records displayed |
| Apply multiple filters | Combined filtering conditions applied |
| Sort by order date | Latest orders displayed first |
| Sort by total amount | Highest amounts displayed first |
| Sort by customer name | Alphabetical customer ordering |
| Sort by order status | Alphabetical status ordering |
| Group repeated product records | Combined quantity and amount calculated |
| Retrieve empty dataset | Empty table and zero statistics displayed |
| Submit invalid date range | Validation error returned |
| Submit invalid sorting option | Request rejected |
| Access API without authentication | Request rejected |
| Access administrator API as ordinary member | Access denied |
| Export filtered sales records | CSV file generated |

### 14.4 Example Dashboard Test

The following filters can be used to demonstrate combined SQL operations using the original sales dataset:

| Filter | Value |
|---|---|
| Start Date | 1 January 2025 |
| End Date | 30 April 2025 |
| Product Type | Insulated Bottle |
| Gender | Female |
| Order Status | COMPLETED |
| Sort By | Total Amount |

Previously obtained results:

| Statistic | Result |
|---|---:|
| Total Orders | 4 |
| Total Revenue | $258.30 |
| Average Order Value | $64.58 |
| Total Customers | 2 |
| Grouped Sales Records | 5 |

These values may differ if the underlying sales data is modified.

Note: The original sales records are from 2025. Select an appropriate historical date range when testing the dashboard.

---

## 15. Git Version Control

Separate feature branches were used to organize application development.

| Branch | Purpose |
|---|---|
| main | Integrated application |
| feature/review-management | Review management development |
| feature/comment-management | Comment management development |
| feature/admin-dashboard | Administrator sales dashboard development |

Meaningful commit messages were used to document database implementation, backend integration, frontend development and usability improvements.

### 15.1 Major Integration Milestones

| Commit | Description |
|---|---|
| [4ff501f](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/4ff501f) | Merge completed review management functionality |
| [7ecb607](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/7ecb607) | Merge completed comment management functionality |
| [ee86f95](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/ee86f95) | Merge completed administrator dashboard |
| [a1bef75](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/a1bef75) | Merge comment and nested reply visibility enhancements |
| [3f144b6](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/3f144b6) | Merge standardized timestamp formatting |

### 15.2 Additional Implementation Milestones

| Commit | Description |
|---|---|
| [553d6a5](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/553d6a5) | Implement eligible purchase retrieval |
| [fdf5416](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/fdf5416) | Implement recursive comment retrieval |
| [770f653](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/770f653) | Implement summarized sales data function |
| [48f0ca7](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/48f0ca7) | Protect administrator sales summary API |
| [a1e4308](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/a1e4308) | Implement dashboard integration and CSV export |
| [8f81863](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/8f81863) | Implement collapsible nested replies |
| [22ea5c2](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/22ea5c2) | Implement show more and show fewer comments |
| [e4b97ca](https://github.com/LaMinPoPo/DBS-CA1-ay2627s2/commit/e4b97ca) | Standardize review and comment timestamps |

---

## 16. Current Limitations

- Historical purchase prices are not stored in the original database schema. Sales amounts are calculated using current product unit prices.
- Comment visibility controls operate at the presentation level rather than using database pagination.
- Expanded comment states may reset when the comment section is refreshed.
- The application does not introduce new sales order creation functionality because it is outside the assignment scope.
- Comment editing is not supported according to the assignment requirements.

---

## 17. Learning Outcomes

Through the development of this project, I gained practical experience in:

- Relational database design and entity relationships.
- Database constraints and referential integrity.
- PostgreSQL user-defined functions.
- PL/pgSQL programming.
- Recursive Common Table Expressions.
- SQL joins, filtering, grouping, sorting and aggregation.
- Conditional aggregation and NULL handling.
- JSONB data processing.
- Parameterized database queries.
- REST API development.
- Model, controller and route architecture.
- Authentication and authorization.
- Asynchronous JavaScript programming.
- Recursive frontend rendering.
- Database and application testing.
- Error handling and business rule validation.
- Git feature branch development and integration.

This project strengthened my understanding of how relational database concepts can be applied to practical full-stack application development.

---

## 18. Acknowledgements

The original HydroMax Shop application, database schema and assignment materials were provided as part of the ST0525 Database Systems module at Singapore Polytechnic.

The additional database entities, PostgreSQL functions, review management functionality, hierarchical comment management, administrator dashboard integration and user interface enhancements were implemented as part of this individual assignment.

---

## Author

**La Min Po Po**

Diploma in Information Technology  
Singapore Polytechnic

GitHub: [LaMinPoPo](https://github.com/LaMinPoPo)

---

*Developed as part of the ST0525 Database Systems CA1 Individual Project, AY2026/2027 Semester 2.*
