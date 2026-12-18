import { MigrationInterface, QueryRunner } from 'typeorm';

export class PosRegisters1700000000014 implements MigrationInterface {
  name = 'PosRegisters1700000000014';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "pos_registers" (
        "id" SERIAL PRIMARY KEY,
        "status" varchar(16) NOT NULL DEFAULT 'OPEN',
        "opened_by_id" integer REFERENCES "users"("id"),
        "opened_by_name" varchar NOT NULL,
        "opened_at" timestamptz NOT NULL DEFAULT now(),
        "opening_usd" decimal(12,2) NOT NULL DEFAULT 0.00,
        "opening_khr" decimal(14,0) NOT NULL DEFAULT 0,
        "opening_note" text NOT NULL DEFAULT '',
        "closed_by_id" integer REFERENCES "users"("id"),
        "closed_by_name" varchar,
        "closed_at" timestamptz,
        "counted_usd" decimal(12,2),
        "counted_khr" decimal(14,0),
        "expected_usd" decimal(12,2),
        "expected_khr" decimal(14,0),
        "variance_usd" decimal(12,2),
        "variance_khr" decimal(14,0),
        "cash_sales_usd" decimal(12,2) NOT NULL DEFAULT 0.00,
        "cash_sales_khr" decimal(14,0) NOT NULL DEFAULT 0,
        "khqr_sales_usd" decimal(12,2) NOT NULL DEFAULT 0.00,
        "card_sales_usd" decimal(12,2) NOT NULL DEFAULT 0.00,
        "cash_refunds_usd" decimal(12,2) NOT NULL DEFAULT 0.00,
        "cash_refunds_khr" decimal(14,0) NOT NULL DEFAULT 0,
        "sales_count" integer NOT NULL DEFAULT 0,
        "closing_note" text NOT NULL DEFAULT ''
      );

      CREATE UNIQUE INDEX IF NOT EXISTS "idx_pos_registers_single_open"
        ON "pos_registers" ("status")
        WHERE "status" = 'OPEN';

      CREATE INDEX IF NOT EXISTS "idx_pos_registers_opened_at"
        ON "pos_registers" ("opened_at" DESC);
    `);

    await queryRunner.query(`
      UPDATE "platform_settings"
      SET "features" = COALESCE("features", '{}'::jsonb) || '{"pos_register": true}'::jsonb
      WHERE "id" = 1 AND NOT (COALESCE("features", '{}'::jsonb) ? 'pos_register');
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS "idx_pos_registers_opened_at";
      DROP INDEX IF EXISTS "idx_pos_registers_single_open";
      DROP TABLE IF EXISTS "pos_registers";
    `);
  }
}
