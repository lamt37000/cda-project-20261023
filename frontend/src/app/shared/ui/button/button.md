# Boutons

Les boutons de l'application sont trois composants standalone. Chacun correspond à une **action**, pas à une couleur. Choisissez le bouton d'après ce que fait l'utilisateur ; l'apparence suit.

## Quel bouton utiliser ?

| Composant      | Sélecteur           | Action                                                 | Texte par défaut | Apparence                           |
| -------------- | ------------------- | ------------------------------------------------------ | ---------------- | ----------------------------------- |
| `SaveButton`   | `app-save-button`   | Enregistrer, valider un formulaire (action principale) | « Enregistrer »  | Fond jaune citron, texte noir       |
| `CancelButton` | `app-cancel-button` | Annuler, fermer, revenir en arrière                    | « Annuler »      | Fond noir, texte blanc              |
| `DangerButton` | `app-danger-button` | Se déconnecter, supprimer (action destructrice)        | « Deconnecter »  | Fond blanc, texte et bordure rouges |

Dans un même écran, gardez un seul `app-save-button` : c'est l'action principale.

## Utilisation

Importez le composant dans le composant qui l'utilise :

```ts
import { SaveButton } from '../shared/ui/button/save-button/save-button';
import { CancelButton } from '../shared/ui/button/cancel-button/cancel-button';

@Component({
  selector: 'app-member-form',
  imports: [SaveButton, CancelButton],
  templateUrl: './member-form.html',
})
export class MemberForm {}
```

Puis dans le template :

```html
<app-save-button (clicked)="save()" />
<app-cancel-button (clicked)="cancel()" />
<app-danger-button (clicked)="logout()" />
```

Le chemin d'import dépend de l'emplacement de votre composant.

## Entrées et sortie

Les trois boutons ont les mêmes entrées, héritées de `AbstractButton`.

| Entrée      | Type                              | Défaut                     | Rôle                                                           |
| ----------- | --------------------------------- | -------------------------- | -------------------------------------------------------------- |
| `label`     | `string`                          | texte par défaut du bouton | Texte affiché                                                  |
| `disabled`  | `boolean`                         | `false`                    | Désactive le bouton                                            |
| `loading`   | `boolean`                         | `false`                    | Affiche un indicateur de chargement et désactive le bouton     |
| `type`      | `'button' \| 'submit' \| 'reset'` | `'button'`                 | Type HTML du bouton                                            |
| `size`      | `'sm' \| 'md' \| 'lg'`            | `'md'`                     | Taille                                                         |
| `fullWidth` | `boolean`                         | `false`                    | Le bouton prend toute la largeur disponible                    |
| `ariaLabel` | `string`                          | aucun                      | Texte lu par les lecteurs d'écran, à la place du texte visible |

| Sortie    | Type         | Émise quand                                                            |
| --------- | ------------ | ---------------------------------------------------------------------- |
| `clicked` | `MouseEvent` | L'utilisateur clique, sauf si le bouton est désactivé ou en chargement |

Utilisez `(clicked)`, pas `(click)` : `(click)` se déclenche aussi quand le bouton est désactivé.

## Exemples

### Changer le texte

```html
<app-danger-button label="Supprimer" (clicked)="delete()" />
<app-save-button label="Créer le compte" (clicked)="create()" />
```

### Pendant une requête

`loading` désactive le bouton et empêche les doubles clics :

```ts
protected readonly isSaving = signal(false);

protected async save(): Promise<void> {
  this.isSaving.set(true);
  try {
    await this.memberService.save(this.form.value);
  } finally {
    this.isSaving.set(false);
  }
}
```

```html
<app-save-button [loading]="isSaving()" (clicked)="save()" />
```

### Dans un formulaire

Mettez `type="submit"` et traitez l'envoi sur le formulaire, pas sur le bouton. La touche Entrée fonctionne alors aussi :

```html
<form (submit)="onSubmit($event)">
  <!-- champs -->
  <app-cancel-button (clicked)="cancel()" />
  <app-save-button type="submit" />
</form>
```

```ts
protected onSubmit(event: Event): void {
  event.preventDefault(); // évite le rechargement de la page
  // enregistrer...
}
```

Le projet recommande Signal Forms pour les nouveaux formulaires : branchez leur soumission sur le `<form>` de la même façon.

Laissez le bouton Annuler en `type="button"` (la valeur par défaut) pour qu'il n'envoie pas le formulaire.

### Taille et largeur

```html
<app-save-button size="sm" /> <app-save-button size="lg" [fullWidth]="true" />
```

## Accessibilité

- Les couleurs respectent les contrastes WCAG AA : texte au moins 4,5:1, contour de focus au moins 3:1.
- Le contour de focus apparaît à la navigation au clavier.
- Pendant le chargement, le bouton porte `aria-busy="true"`.
- Si le texte visible ne suffit pas à comprendre l'action, ajoutez `ariaLabel`, par exemple `ariaLabel="Supprimer le membre Jean Dupont"`.

## Ajouter un nouveau bouton

1. Générez le composant depuis `frontend/` :
   ```bash
   npx ng g c shared/ui/button/<action>-button
   ```
   Le chemin part de `src/app`. N'ajoutez ni `/` au début ni le nom du fichier à la fin.
2. Supprimez le fichier `<action>-button.html` généré.
3. Faites hériter la classe de `AbstractButton` et utilisez le template et le CSS communs :
   ```ts
   /** Bouton de ... (décrire l'action). */
   @Component({
     selector: 'app-<action>-button',
     styleUrls: ['../button.css', './<action>-button.css'],
     templateUrl: '../button.html',
   })
   export class <Action>Button extends AbstractButton {
     protected readonly defaultLabel = '...';
   }
   ```
4. Définissez les couleurs dans `<action>-button.css` :
   ```css
   :host {
     --btn-bg: ...; /* fond */
     --btn-bg-hover: ...; /* fond au survol */
     --btn-text: ...; /* texte */
     --btn-border: ...; /* bordure, optionnel (transparente par défaut) */
     --btn-focus: ...; /* contour de focus, optionnel (couleur de survol par défaut) */
   }
   ```
   Vérifiez les contrastes, par exemple avec le [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/).
5. Copiez le `.spec.ts` d'un autre bouton et adaptez le nom de la classe et le texte par défaut.
6. Ajoutez le bouton au tableau « Quel bouton utiliser ? » de ce document, en français et en anglais.

## Organisation des fichiers

```
shared/ui/button/
├── abstract-button.ts   logique commune (entrées, sortie, états)
├── button.html          template commun
├── button.css           style commun, basé sur les variables CSS
├── save-button/         couleurs et texte par défaut de chaque bouton
├── cancel-button/
└── danger-button/
```

Pour modifier le comportement ou la forme de tous les boutons, changez les fichiers communs. Pour changer la couleur d'un seul bouton, changez seulement son fichier `.css`.

---------------------------------------
# Buttons

The application's buttons are three standalone components. Each one stands for an **action**, not a colour. Pick the button for what the user is doing; the look follows.

## Which button should I use?

| Component      | Selector            | Action                               | Default text  | Look                                  |
| -------------- | ------------------- | ------------------------------------ | ------------- | ------------------------------------- |
| `SaveButton`   | `app-save-button`   | Save, submit a form (main action)    | "Enregistrer" | Lemon-yellow background, black text   |
| `CancelButton` | `app-cancel-button` | Cancel, close, go back               | "Annuler"     | Black background, white text          |
| `DangerButton` | `app-danger-button` | Log out, delete (destructive action) | "Deconnecter" | White background, red text and border |

The default texts are in French because the user interface is in French.

Keep a single `app-save-button` per screen: it is the main action.

## Usage

Import the component into the component that uses it:

```ts
import { SaveButton } from '../shared/ui/button/save-button/save-button';
import { CancelButton } from '../shared/ui/button/cancel-button/cancel-button';

@Component({
  selector: 'app-member-form',
  imports: [SaveButton, CancelButton],
  templateUrl: './member-form.html',
})
export class MemberForm {}
```

Then in the template:

```html
<app-save-button (clicked)="save()" />
<app-cancel-button (clicked)="cancel()" />
<app-danger-button (clicked)="logout()" />
```

The import path depends on where your component lives.

## Inputs and output

All three buttons have the same inputs, inherited from `AbstractButton`.

| Input       | Type                              | Default                   | Purpose                                                  |
| ----------- | --------------------------------- | ------------------------- | -------------------------------------------------------- |
| `label`     | `string`                          | the button's default text | Text shown                                               |
| `disabled`  | `boolean`                         | `false`                   | Disables the button                                      |
| `loading`   | `boolean`                         | `false`                   | Shows a loading indicator and disables the button        |
| `type`      | `'button' \| 'submit' \| 'reset'` | `'button'`                | HTML button type                                         |
| `size`      | `'sm' \| 'md' \| 'lg'`            | `'md'`                    | Size                                                     |
| `fullWidth` | `boolean`                         | `false`                   | The button takes the full available width                |
| `ariaLabel` | `string`                          | none                      | Text read by screen readers, instead of the visible text |

| Output    | Type         | Emitted when                                              |
| --------- | ------------ | --------------------------------------------------------- |
| `clicked` | `MouseEvent` | The user clicks, unless the button is disabled or loading |

Use `(clicked)`, not `(click)`: `(click)` also fires when the button is disabled.

## Examples

### Change the text

```html
<app-danger-button label="Supprimer" (clicked)="delete()" />
<app-save-button label="Créer le compte" (clicked)="create()" />
```

### During a request

`loading` disables the button and prevents double clicks:

```ts
protected readonly isSaving = signal(false);

protected async save(): Promise<void> {
  this.isSaving.set(true);
  try {
    await this.memberService.save(this.form.value);
  } finally {
    this.isSaving.set(false);
  }
}
```

```html
<app-save-button [loading]="isSaving()" (clicked)="save()" />
```

### In a form

Set `type="submit"` and handle submission on the form, not on the button. The Enter key then works too:

```html
<form (submit)="onSubmit($event)">
  <!-- fields -->
  <app-cancel-button (clicked)="cancel()" />
  <app-save-button type="submit" />
</form>
```

```ts
protected onSubmit(event: Event): void {
  event.preventDefault(); // prevents the page from reloading
  // save...
}
```

The project recommends Signal Forms for new forms: wire their submission on the `<form>` the same way.

Leave the Cancel button as `type="button"` (the default) so that it does not submit the form.

### Size and width

```html
<app-save-button size="sm" /> <app-save-button size="lg" [fullWidth]="true" />
```

## Accessibility

- The colours meet WCAG AA contrast: text at least 4.5:1, focus outline at least 3:1.
- The focus outline shows during keyboard navigation.
- While loading, the button has `aria-busy="true"`.
- If the visible text is not enough to understand the action, add `ariaLabel`, for example `ariaLabel="Supprimer le membre Jean Dupont"`.

## Adding a new button

1. Generate the component from `frontend/`:
   ```bash
   npx ng g c shared/ui/button/<action>-button
   ```
   The path starts at `src/app`. Do not add a leading `/` or the file name at the end.
2. Delete the generated `<action>-button.html` file.
3. Make the class extend `AbstractButton` and use the shared template and CSS:
   ```ts
   /** Button for ... (describe the action). */
   @Component({
     selector: 'app-<action>-button',
     styleUrls: ['../button.css', './<action>-button.css'],
     templateUrl: '../button.html',
   })
   export class <Action>Button extends AbstractButton {
     protected readonly defaultLabel = '...';
   }
   ```
4. Set the colours in `<action>-button.css`:
   ```css
   :host {
     --btn-bg: ...; /* background */
     --btn-bg-hover: ...; /* background on hover */
     --btn-text: ...; /* text */
     --btn-border: ...; /* border, optional (transparent by default) */
     --btn-focus: ...; /* focus outline, optional (hover colour by default) */
   }
   ```
   Check the contrast, for example with the [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/).
5. Copy another button's `.spec.ts` and update the class name and default text.
6. Add the button to the "Which button should I use?" table in this document, in English and French.

## File layout

```
shared/ui/button/
├── abstract-button.ts   shared logic (inputs, output, states)
├── button.html          shared template
├── button.css           shared style, based on CSS variables
├── save-button/         each button's colours and default text
├── cancel-button/
└── danger-button/
```

To change the behaviour or shape of every button, edit the shared files. To change one button's colour, edit only its `.css` file.
