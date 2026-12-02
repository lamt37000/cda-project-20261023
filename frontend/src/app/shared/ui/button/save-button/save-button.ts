import { Component } from '@angular/core';
import { AbstractButton } from '../abstract-button';

/** Bouton d'enregistrement (action principale : enregistrer, valider un formulaire). */
@Component({
  selector: 'app-save-button',
  styleUrls: ['../button.css', './save-button.css'],
  templateUrl: '../button.html',
})
export class SaveButton extends AbstractButton {
  protected readonly defaultLabel = 'Enregistrer';
}
