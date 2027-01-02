-- ============================================================
-- ADMINISTRATOR DASHBOARD
-- Function: get_sale_order_summary
-- ============================================================

-- ST0525 Database Systems CA1
-- Retrieves summarised sales order data for the administrator dashboard.
--
-- Combines multiple SQL operations:
-- 1. JOIN operations to retrieve related customer, order and product data.
-- 2. Filtering based on administrator-selected criteria.
-- 3. Grouping and aggregation to summarise sales records.
-- 4. Calculation of dashboard statistics.
-- 5. Conditional sorting based on the selected sorting option.
-- 6. JSONB formatting for integration with the backend and frontend.
--
-- NULL filter parameters indicate that no filtering is applied
-- for the corresponding criteria.
-- The default sorting option is order_date.

CREATE OR REPLACE FUNCTION public.get_sale_order_summary(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_product_type VARCHAR DEFAULT NULL,
    p_gender CHAR DEFAULT NULL,
    p_status VARCHAR DEFAULT NULL,
    p_sort_by VARCHAR DEFAULT 'order_date'
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
    -- Store the final JSONB result containing the grouped sales records
    -- and aggregated dashboard statistics.
    v_result JSONB;

BEGIN

    -- Validate date range
    -- Perform this validation only when both dates are provided.
    -- Prevent the start date from being later than the end date.
    IF p_start_date IS NOT NULL
       AND p_end_date IS NOT NULL
       AND p_start_date > p_end_date THEN

        RAISE EXCEPTION
            'Start date cannot be after end date.';

    END IF;

    -- Validate gender
    -- Restrict the gender filter to the supported values M and F.
    -- NULL indicates that no gender filtering is required.
    IF p_gender IS NOT NULL
       AND p_gender NOT IN ('M', 'F') THEN

        RAISE EXCEPTION
            'Invalid gender filter.';

    END IF;

    -- Validate order status
    -- Restrict the status filter to the supported order statuses.
    -- NULL allows records with any order status to be retrieved.
    IF p_status IS NOT NULL
       AND p_status NOT IN (
           'COMPLETED',
           'PACKING',
           'CANCELLED'
       ) THEN

        RAISE EXCEPTION
            'Invalid order status.';

    END IF;

    -- Validate sorting option
    -- Allow only the four supported sorting options.
    -- Reject NULL or unsupported sorting values.
    -- This allows conditional sorting without constructing dynamic SQL.
    IF p_sort_by IS NULL
       OR p_sort_by NOT IN (
           'order_date',
           'total_amount',
           'customer_name',
           'status'
       ) THEN

        RAISE EXCEPTION
            'Invalid sorting option.';

    END IF;

    -- Retrieve, filter and group sales data
    -- The first Common Table Expression (CTE) combines information
    -- from the member, sale_order, sale_order_item and product tables.
    -- Filtering is applied before grouping and aggregation.
    -- Each resulting record represents a product within a sales order.
    WITH grouped_sales AS (

        SELECT
            -- Retrieve sales order identification and date information.
            so.id AS order_id,
            so.order_datetime,

            -- Retrieve customer identification and demographic information.
            -- The member ID is also used to count distinct customers.
            m.id AS member_id,
            m.username AS customer_name,
            m.gender,

            -- Retrieve product identification and category information.
            p.id AS product_id,
            p.name AS product_name,
            p.product_type,

            -- Calculate the total quantity of the same product
            -- within the same sales order.
            -- SUM combines quantities if multiple order items
            -- reference the same product within an order.
            SUM(soi.quantity) AS quantity,

            -- Retrieve the product's current unit price.
            p.unit_price,

            -- Calculate the total amount for the grouped product.
            -- Multiply each order item's quantity by its unit price
            -- and sum the resulting amounts.
            -- The original database does not store historical unit prices
            -- in sale_order_item, so the current product price is used.
            SUM(
                soi.quantity * p.unit_price
            ) AS total_amount,

            -- Retrieve the current status of the associated sales order.
            so.status

        FROM public.member m

        -- Join member with sale_order to retrieve orders
        -- belonging to each customer.
        JOIN public.sale_order so
            ON m.id = so.member_id

        -- Join sale_order with sale_order_item to retrieve
        -- the individual purchased items within each order.
        JOIN public.sale_order_item soi
            ON so.id = soi.sale_order_id

        -- Join sale_order_item with product to retrieve
        -- product details, categories and current unit prices.
        -- INNER JOIN operations ensure that only matching records
        -- across all four tables are included.
        -- Orders without associated order items are excluded.
        JOIN public.product p
            ON soi.product_id = p.id

        -- Apply optional filtering conditions.
        -- Each filter is ignored when its parameter is NULL.
        -- Multiple filters can be applied simultaneously using AND.
        WHERE
            (
                -- Include orders occurring on or after the start date.
                -- A NULL start date removes the lower date boundary.
                p_start_date IS NULL
                OR so.order_datetime >= p_start_date
            )

            AND (
                -- Include all orders occurring on the selected end date.
                -- Adding one day and using the less-than operator
                -- includes timestamps throughout the entire end date.
                -- A NULL end date removes the upper date boundary.
                p_end_date IS NULL
                OR so.order_datetime <
                    p_end_date + INTERVAL '1 day'
            )

            AND (
                -- Filter records by the selected product category.
                -- NULL allows all product categories to be included.
                p_product_type IS NULL
                OR p.product_type = p_product_type
            )

            AND (
                -- Filter records by the selected customer's gender.
                -- NULL allows customers of any gender to be included.
                p_gender IS NULL
                OR m.gender = p_gender
            )

            AND (
                -- Filter records by the selected sales order status.
                -- NULL allows orders of all statuses to be included.
                p_status IS NULL
                OR so.status = p_status
            )

        -- Group records by sales order, customer, product and order status.
        -- This combines repeated order items for the same product
        -- within the same sales order into a single summarised record.
        -- All selected non-aggregated attributes are included in GROUP BY.
        -- SUM calculates the combined quantity and total amount
        -- for each resulting group.
        GROUP BY
            so.id,
            so.order_datetime,
            m.id,
            m.username,
            m.gender,
            p.id,
            p.name,
            p.product_type,
            p.unit_price,
            so.status

    ),

    -- Calculate dashboard statistics
    -- The second CTE calculates summary statistics using the
    -- filtered and grouped records from grouped_sales.
    -- This ensures that the dashboard statistics reflect
    -- the same filtering criteria as the displayed sales records.
    summary_stats AS (

        SELECT

            -- Count the number of unique sales orders.
            -- DISTINCT prevents orders containing multiple products
            -- from being counted more than once.
            -- Includes all order statuses remaining after filtering.
            COUNT(DISTINCT order_id)
                AS total_orders,

            -- Count the number of unique customers.
            -- DISTINCT prevents customers with multiple orders
            -- or purchased products from being counted repeatedly.
            COUNT(DISTINCT member_id)
                AS total_customers,

            -- Calculate the total revenue from completed orders only.
            -- FILTER excludes PACKING and CANCELLED orders
            -- from the revenue calculation.
            -- COALESCE returns 0 when no completed sales are available.
            -- When product filters are applied, revenue reflects
            -- only the matching product records.
            COALESCE(
                SUM(total_amount)
                FILTER (
                    WHERE status = 'COMPLETED'
                ),
                0
            ) AS total_revenue,

            -- Calculate the average completed order value.
            -- Divide the total completed sales amount by
            -- the number of distinct completed orders.
            -- Both the numerator and denominator use completed orders
            -- to maintain consistency in the calculation.
            COALESCE(
                ROUND(
                    SUM(total_amount)
                    FILTER (
                        WHERE status = 'COMPLETED'
                    )
                    /

                    -- NULLIF converts a zero denominator to NULL,
                    -- preventing division-by-zero errors.
                    -- DISTINCT ensures that each completed order
                    -- is counted only once.
                    NULLIF(
                        COUNT(DISTINCT order_id)
                        FILTER (
                            WHERE status = 'COMPLETED'
                        ),
                        0
                    ),

                    -- Round the average order value to two decimal places.
                    2
                ),

                -- Return 0 when no completed orders are available
                -- or when the calculated average is NULL.
                0
            ) AS avg_order_value

        -- Calculate all statistics from the filtered sales records
        -- rather than directly from the original database tables.
        FROM grouped_sales

    )

    -- Combine sorted records and summary statistics
    -- Build a single JSONB object containing two properties:
    -- rows: the filtered, grouped and sorted sales records.
    -- summary: the aggregated dashboard statistics.
    -- This allows the application to retrieve both sets of information
    -- through a single database function call.
    SELECT jsonb_build_object(

        'rows',

        -- Convert the grouped sales records into a JSONB array.
        -- COALESCE ensures that an empty array is returned
        -- instead of NULL when no matching sales records exist.
        COALESCE(
            (
                SELECT jsonb_agg(

                    -- Convert each grouped sales record into a JSONB object.
                    -- Remove internal member and product identifiers
                    -- because they are not required in the dashboard output.
                    -- These identifiers remain available internally
                    -- for aggregation and sorting.
                    to_jsonb(gs)
                    - 'member_id'
                    - 'product_id'

                    -- Apply conditional sorting using CASE expressions.
                    -- Only the CASE expression matching p_sort_by
                    -- produces the corresponding sorting value.
                    -- This supports multiple sorting options
                    -- without using dynamic SQL.
                    ORDER BY

                        -- Sort by order date from newest to oldest.
                        -- This is the default sorting option.
                        CASE
                            WHEN p_sort_by = 'order_date'
                            THEN gs.order_datetime
                        END DESC NULLS LAST,

                        -- Sort by grouped product amount
                        -- from highest to lowest.
                        CASE
                            WHEN p_sort_by = 'total_amount'
                            THEN gs.total_amount
                        END DESC NULLS LAST,

                        -- Sort customer usernames in ascending order.
                        CASE
                            WHEN p_sort_by = 'customer_name'
                            THEN gs.customer_name
                        END ASC NULLS LAST,

                        -- Sort order statuses in ascending order.
                        -- NULL status values are placed last.
                        CASE
                            WHEN p_sort_by = 'status'
                            THEN gs.status
                        END ASC NULLS LAST,

                        -- Apply secondary sorting criteria to maintain
                        -- consistent ordering when primary values are equal.
                        -- Sort by order ID in descending order,
                        -- followed by product ID in ascending order.
                        gs.order_id DESC,
                        gs.product_id ASC
                )

                FROM grouped_sales gs
            ),

            -- Return an empty JSONB array when no sales records
            -- match the selected filtering criteria.
            '[]'::JSONB
        ),

        'summary',

        -- Convert the aggregated statistics into a JSONB object.
        -- The object contains total_orders, total_customers,
        -- total_revenue and avg_order_value.
        (
            SELECT to_jsonb(ss)
            FROM summary_stats ss
        )

    )

    -- Store the complete JSONB object in the local result variable.
    INTO v_result;

    -- Return the combined sales records and dashboard statistics
    -- to the backend for display on the administrator dashboard.
    RETURN v_result;

END;
$$;