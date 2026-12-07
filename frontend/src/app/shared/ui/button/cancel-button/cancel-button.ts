import { Component } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { AbstractButton } from '../abstract-button';

/** Bouton d'annulation (annuler, fermer, revenir en arrière). */
@Component({
  selector: 'app-cancel-button',
  imports: [HlmButton],
  templateUrl: '../button.html',
})
export class CancelButton extends AbstractButton {
  protected readonly defaultLabel = 'Annuler';
  protected readonly variant = 'default';
  protected override readonly colorClass = 'bg-brand-night text-white hover:bg-brand-night-2';
}
