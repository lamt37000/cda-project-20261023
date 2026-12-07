import { Component } from '@angular/core';
<<<<<<< HEAD
import { HlmButton } from '@spartan-ng/helm/button';
=======
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
import { AbstractButton } from '../abstract-button';

/** Bouton d'annulation (annuler, fermer, revenir en arrière). */
@Component({
  selector: 'app-cancel-button',
<<<<<<< HEAD
  imports: [HlmButton],
=======
  styleUrls: ['../button.css', './cancel-button.css'],
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
  templateUrl: '../button.html',
})
export class CancelButton extends AbstractButton {
  protected readonly defaultLabel = 'Annuler';
<<<<<<< HEAD
  protected readonly variant = 'default';
  protected override readonly colorClass = 'bg-brand-night text-white hover:bg-brand-night-2';
=======
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
}
