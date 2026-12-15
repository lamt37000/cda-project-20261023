# Frontend style guide

How the KINETIK graphic charter is applied in the Angular frontend.

- **Source of truth:** Figma file [*CDA - wire frame with Design System*](https://www.figma.com/design/P04e5TWAL2m7lkX2TRqc9z/CDA--wire-frame-with-Design-System?node-id=236-998&t=lnWn8QGhFpIh2PgK-0), "Design System" frame (node `236:998`).
- **Implementation:** [`frontend/src/styles.css`](../frontend/src/styles.css)
- **UI library:** [spartan/ui](https://www.spartan.ng) (`@spartan-ng/brain` + helm components) on top of Tailwind CSS v4.

## Stylesheet structure

`styles.css` is organised in this order:

1. **Cascade layers and Tailwind:** `theme` and `preflight` are imported into layers. `utilities` is intentionally left unlayered so Tailwind classes can override the unlayered styles injected by ng-icons (`<ng-icon class="size-4">`).
2. **spartan preset** (`@spartan-ng/brain/hlm-tailwind-preset.css`): maps the CSS variables below to Tailwind utilities (`bg-primary`, `text-muted-foreground`, `rounded-md`…) and adds variants (`dark`, `data-open`…). Import it; do not copy it.
3. **Inter font** (`@fontsource-variable/inter`): bundled with the app, with no request to an external CDN.
4. **`:root` tokens:** brand palette, then spartan semantic tokens.
5. **`@theme inline`:** registers the extra tokens (status and brand colours) as Tailwind utilities.
6. **`@layer base`:** default `body` background, text colour and font.

## Colour palette

### Brand palette

| Figma name | Hex | CSS variable | Tailwind colour |
| --- | --- | --- | --- |
| Bleu nuit (`nuit`) | `#131F32` | `--kinetik-night` | `brand-night` |
| Bleu secondaire (`nuit2`) | `#1C2B40` | `--kinetik-night-2` | `brand-night-2` |
| Citron | `#C2EB48` | `--kinetik-lime` | `brand-lime` |
| Citron clair (`citronbg`) | `#EAF7B5` | `--kinetik-lime-light` | `brand-lime-light` |
| Vert | `#3BAA3A` | `--kinetik-green` | `brand-green` |
| Blanc | `#FFFFFF` | `--kinetik-white` | n/a |
| Fond | `#F6F8FA` | `--kinetik-surface` | n/a |
| Bordure | `#E3E8EF` | `--kinetik-border` | n/a |
| Gris texte (`gris`) | `#64748B` | `--kinetik-gray` | n/a |
| Gris 2 (`gris2`) | `#C3CDDB` | `--kinetik-gray-2` | n/a |

### spartan semantic tokens

Prefer these over brand colours in components. spartan components already use them.

| Token | Value | Typical use |
| --- | --- | --- |
| `background` / `foreground` | fond / nuit | Page background and body text |
| `card`, `popover` | blanc / nuit | Cards, menus, dialogs |
| `primary` / `primary-foreground` | citron / nuit | Main call-to-action ("Bouton principal") |
| `secondary` / `secondary-foreground` | bordure / nuit | Secondary actions |
| `muted` / `muted-foreground` | fond / `#5F6F86` | Subtle backgrounds, helper text |
| `accent` / `accent-foreground` | citron clair / nuit | Hover and selected states |
| `destructive` | `#B42318` | Dangerous actions ("Bouton danger"), errors |
| `border`, `input` | bordure | Borders and input outlines |
| `ring` | nuit2 | Focus ring |
| `sidebar-*` | nuit, nuit2, citron | Dark sidebar matching the header |
| `chart-1` … `chart-5` | nuit, citron, vert, info, gris2 | Charts |

### Status colours

Use the strong colour for text and icons and the light colour for the background, as in the Figma badges and alerts:

| Status | Text | Background | Example |
| --- | --- | --- | --- |
| Success | `text-success` (`#216649`) | `bg-success-light` (`#DDF3E6`) | "Opération réussie", "Actif" |
| Warning | `text-warning` (`#8E450A`) | `bg-warning-light` (`#FDEBD9`) | "Attention requise", "En attente" |
| Info | `text-info` (`#1A4F9E`) | `bg-info-light` (`#DDEAFB`) | "Information importante", "À venir" |
| Error | `text-destructive` (`#B42318`) | `bg-destructive-light` (`#FDE3E0`) | "Une erreur est survenue", "Expiré" |

```html
<div class="rounded-lg bg-info-light p-3 text-info">Information importante</div>
```

## Typography

Font: **Inter** (`font-sans`, applied to `body` by default).

| Style | Weight | Size | Tailwind |
| --- | --- | --- | --- |
| Body | Regular 400 | 16 px | `text-base font-normal` |
| Subtitle | Semibold 600 | 20 px | `text-xl font-semibold` |
| Title | Bold 700 | 24 px | `text-2xl font-bold` |

## Radius

`--radius: 0.5rem`. The preset derives the scale from it: `rounded-md` ≈ 6 px for buttons and inputs, `rounded-lg` = 8 px, `rounded-xl` ≈ 11 px for cards.

## Accessibility notes

All text/background pairs above meet WCAG AA (≥ 4.5:1). Differences from Figma and open points:

- **`muted-foreground`** uses `#5F6F86` instead of `gris` `#64748B`. `gris` on `fond` only reaches 4.47:1.
- **Input borders** (`bordure` on white, 1.23:1) are below the 3:1 non-text contrast of WCAG 1.4.11. They are kept as in Figma until the design team reviews them.
- **Citron on white** (1.38:1) must never be used for text or as the only indicator of meaning. Use it as a background with `nuit` text.
- **No dark theme:** Figma does not define one, so there is no `.dark` palette.
- **Focus on a `nuit` background:** the spartan focus ring (`ring` = `nuit2`) is invisible on `nuit` (1.16:1). Links and buttons on a dark background add `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-brand-lime` (12:1). `outline-solid` is needed on spartan buttons, whose `outline-none` otherwise keeps the outline style at `none`.
- **Landing page scale (to be validated):** the public landing page uses a larger scale than the Figma charter to look like a marketing page: section titles `text-3xl md:text-4xl` (instead of 24 px), sections `py-20 md:py-28`, hero title up to `text-6xl`. The rest of the application keeps the charter scale.
- **Hero veil:** flat `bg-brand-night/80` below `lg`, left-to-right gradient from `lg` (95 % → 80 % at 60 % → 55 %). The hero text stays in `max-w-2xl`, where the veil is at least 75 % opaque, which keeps white text above 7:1 even on a white pixel. Do not widen that container without checking the contrast again.
- **Smooth scrolling:** only the public landing page scrolls smoothly to its anchors (`html:has(app-landing)` in `styles.css`), and only when the user does not ask for reduced motion. The rest of the application keeps instant scrolling.

## Rules for contributors

- Use semantic tokens (`bg-primary`, `text-muted-foreground`…) in components. Do not use raw hex values or default Tailwind colours (`bg-blue-500`).
- To change the theme, edit the variables in `styles.css`. Never edit the spartan preset in `node_modules`.
- Add any new colour to Figma first, then to `:root` (and to `@theme inline` if it needs a utility class), and update this document.
- Check contrast (WCAG AA) for every new colour pair.
