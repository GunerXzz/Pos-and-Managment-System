import { MigrationInterface, QueryRunner } from 'typeorm';

export class PlatformFeaturesAndBranding1700000000013 implements MigrationInterface {
  name = 'PlatformFeaturesAndBranding1700000000013';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "user_groups" ("name", "code", "description", "status")
      VALUES (
        'Platform Owner',
        'PLATFORM_OWNER',
        'Platform license control, module feature flags, and live store branding',
        1
      )
      ON CONFLICT ("code") DO NOTHING;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "platform_settings" (
        "id" int PRIMARY KEY DEFAULT 1,
        "plan" varchar(32) NOT NULL DEFAULT 'enterprise',
        "features" jsonb NOT NULL DEFAULT '{"reports":true,"adjustments":true,"returns_exchanges":true,"tailoring":true,"a5_invoice":true,"users_roles":true,"activity_logs":true,"multi_language":true}'::jsonb,
        "branding" jsonb NOT NULL DEFAULT '{"nameEn":null,"nameKm":null,"phone":null,"addressKm":null,"logo":null,"primaryColor":null,"accentColor":null}'::jsonb,
        "updated_by" int NULL,
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "chk_platform_settings_singleton" CHECK ("id" = 1)
      );
    `);

    await queryRunner.query(`
      INSERT INTO "platform_settings" ("id", "plan", "features", "branding")
      VALUES (
        1,
        'enterprise',
        '{"reports":true,"adjustments":true,"returns_exchanges":true,"tailoring":true,"a5_invoice":true,"users_roles":true,"activity_logs":true,"multi_language":true}'::jsonb,
        '{"nameEn":null,"nameKm":null,"phone":null,"addressKm":null,"logo":null,"primaryColor":null,"accentColor":null}'::jsonb
      )
      ON CONFLICT ("id") DO NOTHING;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "platform_settings";`);
    await queryRunner.query(`
      DELETE FROM "user_groups"
      WHERE "code" = 'PLATFORM_OWNER'
        AND NOT EXISTS (
          SELECT 1 FROM "users" WHERE "users"."group_id" = "user_groups"."id"
        );
    `);
  }
}
