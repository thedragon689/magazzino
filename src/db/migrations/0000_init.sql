-- Drizzle ORM migration: init schema
-- Run with: psql $DATABASE_URL -f src/db/migrations/0000_init.sql
-- Or use: npm run db:migrate (after drizzle-kit generate)

CREATE TYPE "user_role" AS ENUM('ADMIN', 'OPERATOR', 'WAREHOUSE', 'VIEWER');
CREATE TYPE "movement_type" AS ENUM('IN', 'OUT', 'TRANSFER');
CREATE TYPE "movement_reason" AS ENUM('PURCHASE', 'SALE', 'ADJUSTMENT', 'WASTE', 'TRANSFER', 'RETURN', 'OTHER');
CREATE TYPE "order_type" AS ENUM('PURCHASE', 'SALE');
CREATE TYPE "order_status" AS ENUM('DRAFT', 'CONFIRMED', 'PARTIALLY_FULFILLED', 'FULFILLED', 'CANCELLED');

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" varchar(255) NOT NULL UNIQUE,
  "password_hash" varchar(255) NOT NULL,
  "role" "user_role" DEFAULT 'VIEWER' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "companies" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" varchar(255) NOT NULL,
  "vat_number" varchar(50),
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "warehouses" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid REFERENCES "companies"("id") ON DELETE SET NULL,
  "name" varchar(255) NOT NULL,
  "code" varchar(50) NOT NULL,
  "address" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "warehouses_code_company" ON "warehouses" ("code", "company_id");

CREATE TABLE IF NOT EXISTS "products" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid REFERENCES "companies"("id") ON DELETE SET NULL,
  "sku" varchar(100) NOT NULL,
  "name" varchar(255) NOT NULL,
  "description" text,
  "category" varchar(100),
  "unit_of_measure" varchar(20) DEFAULT 'pz' NOT NULL,
  "has_variants" boolean DEFAULT false NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "products_sku_company" ON "products" ("sku", "company_id");

CREATE TABLE IF NOT EXISTS "product_variants" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "variant_code" varchar(100) NOT NULL,
  "barcode" varchar(100),
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "suppliers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid REFERENCES "companies"("id") ON DELETE SET NULL,
  "name" varchar(255) NOT NULL,
  "vat_number" varchar(50),
  "email" varchar(255),
  "phone" varchar(50),
  "address" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "customers" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid REFERENCES "companies"("id") ON DELETE SET NULL,
  "name" varchar(255) NOT NULL,
  "vat_number" varchar(50),
  "email" varchar(255),
  "phone" varchar(50),
  "address" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "orders" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "company_id" uuid REFERENCES "companies"("id") ON DELETE SET NULL,
  "type" "order_type" NOT NULL,
  "supplier_id" uuid REFERENCES "suppliers"("id") ON DELETE SET NULL,
  "customer_id" uuid REFERENCES "customers"("id") ON DELETE SET NULL,
  "status" "order_status" DEFAULT 'DRAFT' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "order_items" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "order_id" uuid NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE RESTRICT,
  "product_variant_id" uuid REFERENCES "product_variants"("id") ON DELETE SET NULL,
  "quantity" numeric(15, 4) NOT NULL,
  "unit_price" numeric(15, 4),
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "stock_levels" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "warehouse_id" uuid NOT NULL REFERENCES "warehouses"("id") ON DELETE CASCADE,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
  "product_variant_id" uuid REFERENCES "product_variants"("id") ON DELETE CASCADE,
  "quantity" numeric(15, 4) DEFAULT '0' NOT NULL,
  "min_quantity" numeric(15, 4) DEFAULT '0' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "stock_levels_warehouse_product_variant" ON "stock_levels" ("warehouse_id", "product_id", "product_variant_id");

CREATE TABLE IF NOT EXISTS "movements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "warehouse_id" uuid NOT NULL REFERENCES "warehouses"("id") ON DELETE RESTRICT,
  "product_id" uuid NOT NULL REFERENCES "products"("id") ON DELETE RESTRICT,
  "product_variant_id" uuid REFERENCES "product_variants"("id") ON DELETE SET NULL,
  "type" "movement_type" NOT NULL,
  "quantity" numeric(15, 4) NOT NULL,
  "reason" "movement_reason" NOT NULL,
  "related_order_id" uuid REFERENCES "orders"("id") ON DELETE SET NULL,
  "from_warehouse_id" uuid REFERENCES "warehouses"("id") ON DELETE SET NULL,
  "to_warehouse_id" uuid REFERENCES "warehouses"("id") ON DELETE SET NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "created_by" uuid NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS "idx_movements_warehouse" ON "movements" ("warehouse_id");
CREATE INDEX IF NOT EXISTS "idx_movements_product" ON "movements" ("product_id");
CREATE INDEX IF NOT EXISTS "idx_movements_created_at" ON "movements" ("created_at");
CREATE INDEX IF NOT EXISTS "idx_stock_warehouse" ON "stock_levels" ("warehouse_id");
CREATE INDEX IF NOT EXISTS "idx_stock_product" ON "stock_levels" ("product_id");
CREATE INDEX IF NOT EXISTS "idx_products_sku" ON "products" ("sku");
CREATE INDEX IF NOT EXISTS "idx_products_name" ON "products" ("name");
