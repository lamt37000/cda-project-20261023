import { Component } from '@angular/core';
import { AbstractButton } from '../abstract-button';

/** Bouton d'annulation (annuler, fermer, revenir en arrière). */
@Component({
  selector: 'app-cancel-button',
  styleUrls: ['../button.css', './cancel-button.css'],
  templateUrl: '../button.html',
})
export class CancelButton extends AbstractButton {
  protected readonly defaultLabel = 'Annuler';
}
