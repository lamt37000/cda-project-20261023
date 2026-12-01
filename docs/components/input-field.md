# InputField – Composant générique

## 🇫🇷 Français

Le composant `InputField` est un composant Angular réutilisable permettant de gérer différents types de champs de saisie HTML5 (`text`, `email`, `password`, `number`, `date`, `checkbox`, etc.).

Il est compatible avec **Angular Signal Forms** et prend en charge :

- La gestion de la valeur du champ.
- Les états `disabled`, `readonly` et `required`.
- Les contraintes de validation (`min`, `max`, `pattern`, `minlength`, `maxlength`).
- L'accessibilité avec les attributs ARIA.
- L'affichage des messages d'erreur.

### Exemple d'utilisation

```html
<app-input-field
  inputId="email"
  label="Adresse e-mail"
  type="email"
  placeholder="Votre adresse e-mail"
  [required]="true"
/>
```

Le composant adapte son comportement en fonction du type de champ utilisé.

## 🇬🇧 English

The `InputField` component is a reusable Angular component designed to handle different HTML5 input types (`text`, `email`, `password`, `number`, `date`, `checkbox`, etc.).

It is compatible with **Angular Signal Forms** and supports:

- Input value management.
- `disabled`, `readonly` and `required` states.
- Validation constraints (`min`, `max`, `pattern`, `minlength`, `maxlength`).
- Accessibility through ARIA attributes.
- Validation error messages.

### Usage example

```html
<app-input-field
  inputId="email"
  label="Email address"
  type="email"
  placeholder="Your email address"
  [required]="true"
/>
```

The component automatically adapts its behavior according to the selected input type.
