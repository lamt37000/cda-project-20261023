import { Component } from '@angular/core';
import { AbstractButton } from '../abstract-button';

/** Bouton d'action destructrice (supprimer, se déconnecter). */
@Component({
  selector: 'app-danger-button',
  styleUrls: ['../button.css', './danger-button.css'],
  templateUrl: '../button.html',
})
export class DangerButton extends AbstractButton {
  protected readonly defaultLabel = 'Deconnecter';
}
