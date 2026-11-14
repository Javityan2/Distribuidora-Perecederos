import type { MigrationInterface, QueryRunner } from 'typeorm';

export class GuardarConfirmacionPedido1794550100000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE pedidos ADD confirmacion JSON NULL');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE pedidos DROP COLUMN confirmacion');
  }
}
