import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { ContainerCard } from '../../Shared/container-card/container-card';
import { ContainerLayout } from '../../Shared/container-layout/container-layout';

interface HomeCard {
  title: string;
  details: string;
  dark?: boolean;
  progress?: { done: number; goal: number };
  badge?: string;
  value?: string;
  link?: { label: string; path: string };
}

@Component({
  imports: [RouterLink, HlmBadgeImports, ContainerCard, ContainerLayout],
  selector: 'app-home-page',
  styleUrl: './home-page.css',
  templateUrl: './home-page.html',
})
export class HomePage {
  // Example data from the mockup, until there is a backend
  protected readonly cards: HomeCard[] = [
    {
      title: 'Prochaine séance',
      badge: '✓ Confirmée',
      value: 'Cross training',
      details: 'Lun. 9 novembre · 09:00 · Salle 1 · Avec Camille R.',
    },
    {
      title: 'Mon abonnement',
      value: 'Mensuel',
      details: "Actif jusqu'au [date]",
      link: { label: 'Gérer mon abonnement', path: '/subscriptions-menu' },
    },
  ];
}
