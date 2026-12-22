import { MigrationInterface, QueryRunner } from 'typeorm';

export class UniversalHistoryFlag1700000000016 implements MigrationInterface {
  name = 'UniversalHistoryFlag1700000000016';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "platform_settings"
      SET "features" = jsonb_set(
        COALESCE("features", '{}'::jsonb),
        '{universal_history}',
        'true'::jsonb,
        true
      )
      WHERE "id" = 1
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "platform_settings"
      SET "features" = COALESCE("features", '{}'::jsonb) - 'universal_history'
      WHERE "id" = 1
    `);
  }
}
