-- Stock integrity: non-negative quantity + unique rows for NULL variants
-- (PostgreSQL UNIQUE treats NULL as distinct, so the old index allowed duplicates)

-- Merge duplicate stock rows with NULL product_variant_id (keep newest, sum qty)
WITH dups AS (
  SELECT
    warehouse_id,
    product_id,
    SUM(quantity::numeric) AS total_qty,
    MAX(min_quantity::numeric) AS max_min,
    (array_agg(id ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST))[1] AS keep_id
  FROM stock_levels
  WHERE product_variant_id IS NULL
  GROUP BY warehouse_id, product_id
  HAVING COUNT(*) > 1
),
updated AS (
  UPDATE stock_levels s
  SET
    quantity = d.total_qty,
    min_quantity = d.max_min,
    updated_at = now()
  FROM dups d
  WHERE s.id = d.keep_id
  RETURNING s.id
)
DELETE FROM stock_levels s
USING dups d
WHERE s.warehouse_id = d.warehouse_id
  AND s.product_id = d.product_id
  AND s.product_variant_id IS NULL
  AND s.id <> d.keep_id;
--> statement-breakpoint

-- Clamp any negative quantities before CHECK
UPDATE stock_levels SET quantity = 0, updated_at = now() WHERE quantity::numeric < 0;
--> statement-breakpoint

ALTER TABLE stock_levels
  DROP CONSTRAINT IF EXISTS stock_levels_quantity_non_negative;
--> statement-breakpoint

ALTER TABLE stock_levels
  ADD CONSTRAINT stock_levels_quantity_non_negative CHECK (quantity >= 0);
--> statement-breakpoint

DROP INDEX IF EXISTS stock_levels_warehouse_product_variant;
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS stock_levels_wh_product_no_variant
  ON stock_levels (warehouse_id, product_id)
  WHERE product_variant_id IS NULL;
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS stock_levels_wh_product_with_variant
  ON stock_levels (warehouse_id, product_id, product_variant_id)
  WHERE product_variant_id IS NOT NULL;
