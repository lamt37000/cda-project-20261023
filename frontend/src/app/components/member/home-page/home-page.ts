import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { MemberCard } from '../member-card/member-card';
import { MemberLayout } from '../member-layout/member-layout';

@Component({
  imports: [RouterLink, HlmBadgeImports, HlmButtonImports, MemberCard, MemberLayout],
  selector: 'app-home-page',
  styleUrl: './home-page.css',
  templateUrl: './home-page.html',
})
export class HomePage {
  protected readonly reservations = [
    { course: 'Cross training', date: 'Lun. 9 nov. · 09:00', room: 'Salle 1', confirmed: true },
    {
      course: 'Musculation guidée',
      date: 'Mer. 11 nov. · 17:00',
      room: 'Salle principale',
      confirmed: false,
    },
    { course: 'Yoga débutant', date: 'Ven. 13 nov. · 12:30', room: 'Salle 2', confirmed: true },
  ];

  protected readonly activities = [
    { name: 'Cross training', details: 'Lun. 2 nov. · 60 min · ressenti 4/5' },
    { name: 'Entraînement libre', details: 'Jeu. 29 oct. · 45 min · ressenti 3/5' },
  ];
}
