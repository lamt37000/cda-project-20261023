<?php

namespace App\Equipment\Domain\Dto;

class PaginationDto
{
    public function __construct(
        public array $items,
        public int $total,
    ) {
    }
}
