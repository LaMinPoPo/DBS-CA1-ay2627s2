-- ============================================================
-- ADMINISTRATOR DASHBOARD
-- Function: get_sale_order_summary
-- ============================================================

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
    v_result JSONB;

BEGIN

    -- Validate date range
    IF p_start_date IS NOT NULL
       AND p_end_date IS NOT NULL
       AND p_start_date > p_end_date THEN

        RAISE EXCEPTION
            'Start date cannot be after end date.';

    END IF;

    -- Validate gender
    IF p_gender IS NOT NULL
       AND p_gender NOT IN ('M', 'F') THEN

        RAISE EXCEPTION
            'Invalid gender filter.';

    END IF;

    -- Validate order status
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
    WITH grouped_sales AS (

        SELECT
            so.id AS order_id,
            so.order_datetime,
            m.id AS member_id,
            m.username AS customer_name,
            m.gender,
            p.id AS product_id,
            p.name AS product_name,
            p.product_type,

            SUM(soi.quantity) AS quantity,

            p.unit_price,

            SUM(
                soi.quantity * p.unit_price
            ) AS total_amount,

            so.status

        FROM public.member m

        JOIN public.sale_order so
            ON m.id = so.member_id

        JOIN public.sale_order_item soi
            ON so.id = soi.sale_order_id

        JOIN public.product p
            ON soi.product_id = p.id

        WHERE
            (
                p_start_date IS NULL
                OR so.order_datetime >= p_start_date
            )

            AND (
                p_end_date IS NULL
                OR so.order_datetime <
                    p_end_date + INTERVAL '1 day'
            )

            AND (
                p_product_type IS NULL
                OR p.product_type = p_product_type
            )

            AND (
                p_gender IS NULL
                OR m.gender = p_gender
            )

            AND (
                p_status IS NULL
                OR so.status = p_status
            )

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
    summary_stats AS (

        SELECT

            COUNT(DISTINCT order_id)
                AS total_orders,

            COUNT(DISTINCT member_id)
                AS total_customers,

            COALESCE(
                SUM(total_amount)
                FILTER (
                    WHERE status = 'COMPLETED'
                ),
                0
            ) AS total_revenue,

            COALESCE(
                ROUND(
                    SUM(total_amount)
                    FILTER (
                        WHERE status = 'COMPLETED'
                    )
                    /
                    NULLIF(
                        COUNT(DISTINCT order_id)
                        FILTER (
                            WHERE status = 'COMPLETED'
                        ),
                        0
                    ),
                    2
                ),
                0
            ) AS avg_order_value

        FROM grouped_sales

    )

    -- Combine sorted records and summary statistics
    SELECT jsonb_build_object(

        'rows',

        COALESCE(
            (
                SELECT jsonb_agg(

                    to_jsonb(gs)
                    - 'member_id'
                    - 'product_id'

                    ORDER BY

                        CASE
                            WHEN p_sort_by = 'order_date'
                            THEN gs.order_datetime
                        END DESC NULLS LAST,

                        CASE
                            WHEN p_sort_by = 'total_amount'
                            THEN gs.total_amount
                        END DESC NULLS LAST,

                        CASE
                            WHEN p_sort_by = 'customer_name'
                            THEN gs.customer_name
                        END ASC NULLS LAST,

                        CASE
                            WHEN p_sort_by = 'status'
                            THEN gs.status
                        END ASC NULLS LAST,

                        gs.order_id DESC,
                        gs.product_id ASC
                )

                FROM grouped_sales gs
            ),

            '[]'::JSONB
        ),

        'summary',

        (
            SELECT to_jsonb(ss)
            FROM summary_stats ss
        )

    )

    INTO v_result;

    RETURN v_result;

END;
$$;