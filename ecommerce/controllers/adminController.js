// Import the admin model to access database-related operations
const adminModel = require("../models/adminModel");

// Retrieve sales order summary based on the administrator's selected filters
const getSaleOrderSummary = async (req, res) => {
    try {
        // Extract filtering and sorting parameters from the request URL
        const {
            startDate,
            endDate,
            productType,
            gender,
            status,
            sortBy
        } = req.query;

        // Call the admin model to retrieve the sales order summary
        // Convert empty filter values to null to indicate no filtering
        // Use order_date as the default sorting option
        const result = await adminModel.getSaleOrderSummary({
            startDate: startDate || null,
            endDate: endDate || null,
            productType: productType || null,
            gender: gender || null,
            status: status || null,
            sortBy: sortBy || "order_date"
        });

        // Return HTTP 200 (OK) with the retrieved sales data
        // data contains the grouped sales order records
        // summary contains the aggregated dashboard statistics
        return res.status(200).json({
            success: true,
            data: result.rows,
            summary: result.summary
        });

    } catch (error) {
        // Log the error on the server for debugging purposes
        console.error("Error retrieving sales order summary:", error);

        // Handle PostgreSQL validation and invalid input errors
        // P0001: Custom exception raised by the database function
        // 22007: Invalid date or time format
        // 22008: Date or time field value out of range
        // 22P02: Invalid text representation for a data type
        if (
            ["P0001", "22007", "22008", "22P02"]
                .includes(error.code)
        ) {
            // Return HTTP 400 (Bad Request) with the validation error
            // Allow the frontend to display the error message to the user
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        // Handle unexpected server or database errors
        // Return HTTP 500 (Internal Server Error)
        // Use a generic message to avoid exposing internal system details
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve sales order summary."
        });
    }
};

// Export the controller function for use in the admin routes
module.exports = {
    getSaleOrderSummary
};