import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AgregarCategoriaProducto1794550000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      "ALTER TABLE productos ADD categoria VARCHAR(80) NOT NULL DEFAULT 'Sin categoría'",
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE productos DROP COLUMN categoria');
  }
}
