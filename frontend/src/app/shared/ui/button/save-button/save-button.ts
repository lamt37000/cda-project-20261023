import { Component } from '@angular/core';
<<<<<<< HEAD
import { HlmButton } from '@spartan-ng/helm/button';
=======
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
import { AbstractButton } from '../abstract-button';

/** Bouton d'enregistrement (action principale : enregistrer, valider un formulaire). */
@Component({
  selector: 'app-save-button',
<<<<<<< HEAD
  imports: [HlmButton],
=======
  styleUrls: ['../button.css', './save-button.css'],
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
  templateUrl: '../button.html',
})
export class SaveButton extends AbstractButton {
  protected readonly defaultLabel = 'Enregistrer';
<<<<<<< HEAD
  protected readonly variant = 'default';
=======
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
}
