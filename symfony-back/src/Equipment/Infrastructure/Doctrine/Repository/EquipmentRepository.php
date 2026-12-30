<?php

namespace App\Equipment\Infrastructure\Doctrine\Repository;

use App\Entity\Equipment;
use App\Equipment\Domain\Adapter\EquipmentRepoInterface;
use App\Equipment\Domain\Dto\EquipmentDto;
use Doctrine\ORM\EntityManagerInterface;

readonly class EquipmentRepository implements EquipmentRepoInterface
{
    public function __construct(
        private EntityManagerInterface $entityManager
    ){
    }


    /**
     * @return array<EquipmentDto>
     */
    public function getAllPaginated(int $page, int $limit): array
    {
        $results = $this->entityManager->createQueryBuilder()
            ->select('equipment')
            ->from(Equipment::class, 'equipment')
            ->andWhere('equipment.isActive = :isActive')
            ->setParameter('isActive', true)
            ->setFirstResult(($page - 1) * $limit)
            ->setMaxResults($limit)
            ->getQuery()
            ->getResult();

        return array_map(fn (Equipment $equipment) => EquipmentDto::fromEntity($equipment), $results);
    }

    public function countAll(): int
    {
        return (int) $this->entityManager->createQueryBuilder()
            ->select('COUNT(equipment.id)')
            ->from(Equipment::class, 'equipment')
            ->andWhere('equipment.isActive = :isActive')
            ->setParameter('isActive', true)
            ->getQuery()
            ->getSingleScalarResult();
    }
}
