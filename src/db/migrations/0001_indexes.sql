-- Migrazione: indici per performance
-- Richiede privilegi per CREATE EXTENSION (superuser/owner)

-- Estensione per ricerche testo (trigram)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ========== LOGS (creato solo se esiste la tabella logs con colonna timestamp_evento) ==========
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'logs' AND column_name = 'timestamp_evento'
  ) THEN
    CREATE INDEX IF NOT EXISTS idx_log_data_brin ON logs USING BRIN (timestamp_evento);
  END IF;
END $$;

-- ========== PRODUCTS ==========
CREATE INDEX IF NOT EXISTS idx_products_sku ON products (sku);
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);
CREATE INDEX IF NOT EXISTS idx_products_company ON products (company_id);

-- ========== WAREHOUSES ==========
CREATE INDEX IF NOT EXISTS idx_warehouses_company ON warehouses (company_id);
CREATE INDEX IF NOT EXISTS idx_warehouses_code ON warehouses (code);

-- ========== STOCK_LEVELS ==========
CREATE INDEX IF NOT EXISTS idx_stock_warehouse ON stock_levels (warehouse_id);
CREATE INDEX IF NOT EXISTS idx_stock_product ON stock_levels (product_id);
CREATE INDEX IF NOT EXISTS idx_stock_variant ON stock_levels (product_variant_id);
CREATE INDEX IF NOT EXISTS idx_stock_warehouse_product ON stock_levels (warehouse_id, product_id);
CREATE INDEX IF NOT EXISTS idx_stock_min_quantity ON stock_levels (quantity, min_quantity);

-- ========== MOVEMENTS ==========
CREATE INDEX IF NOT EXISTS idx_movements_brin ON movements USING BRIN (created_at);
CREATE INDEX IF NOT EXISTS idx_movements_warehouse ON movements (warehouse_id);
CREATE INDEX IF NOT EXISTS idx_movements_product ON movements (product_id);
CREATE INDEX IF NOT EXISTS idx_movements_variant ON movements (product_variant_id);
CREATE INDEX IF NOT EXISTS idx_movements_type ON movements (type);
CREATE INDEX IF NOT EXISTS idx_movements_product_date ON movements (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movements_created_by ON movements (created_by);
CREATE INDEX IF NOT EXISTS idx_movements_related_order ON movements (related_order_id);

-- ========== ORDERS ==========
CREATE INDEX IF NOT EXISTS idx_orders_company ON orders (company_id);
CREATE INDEX IF NOT EXISTS idx_orders_type ON orders (type);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);

-- ========== ORDER_ITEMS ==========
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items (product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_variant ON order_items (product_variant_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_order ON order_items (product_id, order_id);

-- ========== SUPPLIERS & CUSTOMERS ==========
CREATE INDEX IF NOT EXISTS idx_suppliers_company ON suppliers (company_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_name_trgm ON suppliers USING GIN (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_customers_company ON customers (company_id);
CREATE INDEX IF NOT EXISTS idx_customers_name_trgm ON customers USING GIN (name gin_trgm_ops);

-- ========== PRODUCT_VARIANTS (JOIN frequenti) ==========
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants (product_id);

-- ========== FULL-TEXT SEARCH su products (opzionale) ==========
ALTER TABLE products ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('simple', coalesce(name,'') || ' ' || coalesce(description,''))
  ) STORED;
CREATE INDEX IF NOT EXISTS idx_products_search_vector ON products USING GIN (search_vector);
