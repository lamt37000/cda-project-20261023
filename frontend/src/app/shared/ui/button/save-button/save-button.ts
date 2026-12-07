import { Component } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { AbstractButton } from '../abstract-button';

/** Bouton d'enregistrement (action principale : enregistrer, valider un formulaire). */
@Component({
  selector: 'app-save-button',
  imports: [HlmButton],
  templateUrl: '../button.html',
})
export class SaveButton extends AbstractButton {
  protected readonly defaultLabel = 'Enregistrer';
  protected readonly variant = 'default';
}
