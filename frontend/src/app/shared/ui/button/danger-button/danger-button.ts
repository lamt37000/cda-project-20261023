import { Component } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { AbstractButton } from '../abstract-button';

/** Bouton d'action destructrice (supprimer, se déconnecter). */
@Component({
  selector: 'app-danger-button',
  imports: [HlmButton],
  templateUrl: '../button.html',
})
export class DangerButton extends AbstractButton {
  protected readonly defaultLabel = 'Déconnecter';
  protected readonly variant = 'outline';
  protected override readonly colorClass =
    'border-destructive text-destructive hover:bg-destructive-light hover:text-destructive';
}
