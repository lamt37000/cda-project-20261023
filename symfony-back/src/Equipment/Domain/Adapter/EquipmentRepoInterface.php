<?php

namespace App\Equipment\Domain\Adapter;

interface EquipmentRepoInterface
{
    public function getAllPaginated(int $page, int $limit): array;

    public function countAll(): int;
}
