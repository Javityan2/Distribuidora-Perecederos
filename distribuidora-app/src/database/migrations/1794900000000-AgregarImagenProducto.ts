import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AgregarImagenProducto1794900000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE productos ADD imagen VARCHAR(255) NULL',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE productos DROP COLUMN imagen');
  }
}
