import { Component } from '@angular/core';
<<<<<<< HEAD
import { HlmButton } from '@spartan-ng/helm/button';
=======
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
import { AbstractButton } from '../abstract-button';

/** Bouton d'action destructrice (supprimer, se déconnecter). */
@Component({
  selector: 'app-danger-button',
<<<<<<< HEAD
  imports: [HlmButton],
=======
  styleUrls: ['../button.css', './danger-button.css'],
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
  templateUrl: '../button.html',
})
export class DangerButton extends AbstractButton {
  protected readonly defaultLabel = 'Deconnecter';
<<<<<<< HEAD
  protected readonly variant = 'outline';
  protected override readonly colorClass =
    'border-destructive text-destructive hover:bg-destructive-light hover:text-destructive';
=======
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
}
