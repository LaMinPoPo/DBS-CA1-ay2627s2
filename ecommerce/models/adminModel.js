// Import the database query helper to execute PostgreSQL queries
const { query } = require("../config/database");

// Retrieve sales order summary
// Accept optional filtering and sorting parameters from the admin controller.
// NULL values indicate that the corresponding filters should not be applied.
// Use order_date as the default sorting option.
const getSaleOrderSummary = async ({
    startDate = null,
    endDate = null,
    productType = null,
    gender = null,
    status = null,
    sortBy = "order_date"
} = {}) => {

    // Execute the get_sale_order_summary() PostgreSQL function.
    // Use a parameterised query ($1 to $6) to separate SQL statements
    // from user-supplied values and prevent SQL injection.
    
    // Explicit type casting ensures that the supplied parameters
    // match the PostgreSQL function's expected parameter types.
    
    // DATE: Start and end dates for filtering sales records.
    // VARCHAR: Product category, order status and sorting option.
    // BPCHAR: PostgreSQL's internal type for CHAR, used for gender.
    // BPCHAR without a length avoids truncating invalid gender inputs
    // before the database function performs validation.
    
    // The database function handles validation, joins, filtering,
    // grouping, aggregation and sorting at the database level.
    // The combined JSONB result is returned using the summary_result alias.
    const result = await query(
        `SELECT public.get_sale_order_summary(
            $1::DATE,
            $2::DATE,
            $3::VARCHAR,
            $4::BPCHAR,
            $5::VARCHAR,
            $6::VARCHAR
        ) AS summary_result`,
        [
            // Supply parameter values in the same order
            // as their corresponding SQL placeholders.
            startDate,
            endDate,
            productType,
            gender,
            status,
            sortBy
        ]
    );

    // Extract the JSONB result from the first returned row.
    // The database query helper converts summary_result
    // from snake_case to camelCase (summaryResult).

    // The returned object contains:
    // rows: Filtered, grouped and sorted sales records.
    // summary: Aggregated dashboard statistics, including total orders,
    // total customers, total revenue and average order value.
    //
    // Return the result to the admin controller for API response handling.
    return result.rows[0].summaryResult;
};

// Export the model function for use in adminController.js
module.exports = {
    getSaleOrderSummary
};