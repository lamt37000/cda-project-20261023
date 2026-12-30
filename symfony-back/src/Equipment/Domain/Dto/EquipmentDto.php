<?php

namespace App\Equipment\Domain\Dto;

use App\Entity\Equipment;
use DateTimeImmutable;

readonly class EquipmentDto
{
    public function __construct(
        public int $id,
        public string $code,
        public string $name,
        public string $description = '',
        public string $reference = '',
        public bool $isActive = true,
        public string $type = '',
        public int $quantity = 0,
        public array $statusCounts = ['GOOD' => 0, 'TO_REPAIR' => 0, 'BROKEN' => 0],
        public DateTimeImmutable $createdAt = new DateTimeImmutable(),
        public ?DateTimeImmutable $updatedAt = new DateTimeImmutable(),
    ) {
    }

    static function fromEntity(Equipment $entity): self
    {
        return new self(
            $entity->getId(),
            $entity->getCode(),
            $entity->getName(),
            $entity->getDescription(),
            $entity->getReference(),
            $entity->isActive(),
            $entity->getEquipmentType()->getCode(),
            0, // calcul à faire avec un count,
            ['GOOD' => 0, 'TO_REPAIR' => 0, 'BROKEN' => 0],
            $entity->getCreatedAt(),
            $entity->getUpdatedAt(),
        );
    }
}
