<?php

namespace App\Equipment\Infrastructure\Controller;

use App\Equipment\Domain\Adapter\EquipmentRepoInterface;
use App\Equipment\Domain\Dto\PaginationDto;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

final class EquipmentController extends AbstractController
{
    public function __construct(
        private readonly EquipmentRepoInterface $equipmentRepository,
    ) {
    }


    #[Route(path: '/equipment', name: 'app_get_equipment', methods: ['GET'])]
    public function getEquipments(Request $request): JsonResponse
    {
        $limit = $request->query->getInt('pageSize', 10);
        $page = $request->query->getInt('page', 1);

        $equipments = $this->equipmentRepository->getAllPaginated($page, $limit);
        $total = $this->equipmentRepository->countAll();

        return $this->json(new PaginationDto($equipments, $total));
    }
}
