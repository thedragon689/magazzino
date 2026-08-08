-- Multi-tenant: bind users to companies; backfill and enforce NOT NULL on tenant FKs

DO $$
DECLARE
  cid uuid;
BEGIN
  SELECT id INTO cid FROM companies ORDER BY created_at ASC LIMIT 1;
  IF cid IS NULL THEN
    INSERT INTO companies (id, name, created_at, updated_at)
    VALUES ('00000000-0000-4000-8000-000000000001'::uuid, 'Default', NOW(), NOW())
    RETURNING id INTO cid;
  END IF;

  UPDATE products SET company_id = cid WHERE company_id IS NULL;
  UPDATE warehouses SET company_id = cid WHERE company_id IS NULL;
  UPDATE suppliers SET company_id = cid WHERE company_id IS NULL;
  UPDATE customers SET company_id = cid WHERE company_id IS NULL;
  UPDATE orders SET company_id = cid WHERE company_id IS NULL;
END $$;
--> statement-breakpoint

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "company_id" uuid;--> statement-breakpoint

UPDATE "users"
SET "company_id" = (SELECT id FROM companies ORDER BY created_at ASC LIMIT 1)
WHERE "company_id" IS NULL;--> statement-breakpoint

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_company_id_companies_id_fk'
  ) THEN
    ALTER TABLE "users"
      ADD CONSTRAINT "users_company_id_companies_id_fk"
      FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT;
  END IF;
END $$;--> statement-breakpoint

ALTER TABLE "users" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "warehouses" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "suppliers" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "customers" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "company_id" SET NOT NULL;--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "idx_users_company" ON "users" ("company_id");
