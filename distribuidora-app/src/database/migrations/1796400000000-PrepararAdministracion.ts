import type { MigrationInterface, QueryRunner } from 'typeorm';

export class PrepararAdministracion1796400000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE productos ADD activo TINYINT(1) NOT NULL DEFAULT 1',
    );
    await queryRunner.query(
      'ALTER TABLE lotes ADD costo_unitario DECIMAL(12,2) NULL',
    );
    await queryRunner.query(
      'ALTER TABLE lotes ADD CONSTRAINT chk_lotes_costo CHECK (costo_unitario IS NULL OR costo_unitario >= 0)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE lotes DROP CHECK chk_lotes_costo');
    await queryRunner.query('ALTER TABLE lotes DROP COLUMN costo_unitario');
    await queryRunner.query('ALTER TABLE productos DROP COLUMN activo');
  }
}
