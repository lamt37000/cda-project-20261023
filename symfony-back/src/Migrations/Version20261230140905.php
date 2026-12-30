<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

/**
 * Auto-generated Migration: Please modify to your needs!
 */
final class Version20261230140905 extends AbstractMigration
{
    public function getDescription(): string
    {
        return '';
    }

    public function up(Schema $schema): void
    {
        // this up() migration is auto-generated, please modify it to your needs
        $this->addSql('CREATE TABLE equipment (id INT AUTO_INCREMENT NOT NULL, code VARCHAR(10) NOT NULL, name VARCHAR(50) NOT NULL, description LONGTEXT DEFAULT NULL, reference VARCHAR(50) DEFAULT NULL, is_active TINYINT NOT NULL, created_at DATETIME NOT NULL, updated_at DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP, equipment_type_id INT NOT NULL, UNIQUE INDEX UNIQ_D338D58377153098 (code), INDEX IDX_D338D583B337437C (equipment_type_id), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('CREATE TABLE equipment_type (id INT AUTO_INCREMENT NOT NULL, code VARCHAR(10) NOT NULL, name VARCHAR(50) NOT NULL, description LONGTEXT DEFAULT NULL, is_active TINYINT NOT NULL, UNIQUE INDEX UNIQ_B65A862F77153098 (code), PRIMARY KEY (id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE equipment ADD CONSTRAINT FK_D338D583B337437C FOREIGN KEY (equipment_type_id) REFERENCES equipment_type (id)');

        $this->addSql(<<<'SQL'
            INSERT INTO equipment_type (id, code, name, is_active) VALUES
              (1, 'CARDIO', 'Cardio', 1),
              (2, 'STRENGTH', 'Force', 1),
              (3, 'ACCESSORY', 'Accessoire', 1)
            SQL);

        $this->addSql(<<<'SQL'
            INSERT INTO equipment (code, name, description, reference, equipment_type_id, is_active, created_at) VALUES
              ('MAT-01', 'Tapis de course', 'Tapis de course électrique.', 'TC-2000', 1, 1, '2026-01-01 00:00:00'),
              ('MAT-02', 'Rameur', 'Rameur à résistance magnétique.', 'RM-450', 1, 1, '2026-01-01 00:00:00'),
              ('MAT-03', 'Kettlebell', 'Kettlebell en fonte de 12 kg.', 'KB-12', 2, 1, '2026-01-01 00:00:00'),
              ('MAT-04', 'Corde à sauter', 'Corde à sauter réglable.', 'CS-01', 3, 1, '2026-01-01 00:00:00'),
              ('MAT-05', 'Tapis de yoga', 'Tapis antidérapant.', 'TY-10', 3, 1, '2026-01-01 00:00:00'),
              ('MAT-06', 'Banc de musculation', 'Banc réglable.', 'BM-300', 2, 1, '2026-01-01 00:00:00')
            SQL);
    }

    public function down(Schema $schema): void
    {
        // this down() migration is auto-generated, please modify it to your needs
        $this->addSql('ALTER TABLE equipment DROP FOREIGN KEY FK_D338D583B337437C');
        $this->addSql('DROP TABLE equipment');
        $this->addSql('DROP TABLE equipment_type');
    }
}
