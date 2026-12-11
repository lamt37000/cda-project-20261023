[US] Gérer les types de cours dans une table `course_types`

## Parcours

En tant que gérant ou patron, je veux gérer la liste des types de cours (libellé et couleur) depuis le back-office, afin d'ajouter, renommer ou désactiver un type sans modifier le code.

**Contexte :** les types de cours sont aujourd'hui codés en dur dans `frontend/src/app/models/course.models.ts` :

- `COURSE_TAGS` : 19 types (Cardio, Muscle, Relaxation, Rythme, Renfort, Jambes, Bras, Abdo., Dos, Souplesse, Équilibre, Endurance, Danse, Combat, Hyrox, HIIT, Fonctionnel, Circuit, Running) ;
- `COURSE_TAG_CLASSES` : la couleur (classes Tailwind) du badge de chaque type.

Chaque cours garde ses types en texte JSON dans `courses.tags` (ex. `["Cardio","Rythme"]`), et le filtre par type fait un `LIKE` sur ce texte. La liste s'allonge : il faut la sortir du code et la mettre en base.

**Modèle proposé** (à valider et à reporter dans `docs/DataDiagramV2.mmd`) :

```
COURSE_TYPES
  id          INT PK NOT NULL
  label       VARCHAR(50) NOT NULL   -- libellé, unique
  color       VARCHAR(7)  NOT NULL   -- couleur du badge, hexadécimal #RRGGBB
  is_active   BOOLEAN NOT NULL DEFAULT 1
  created_at  DATETIME NOT NULL
  updated_at  DATETIME

COURSE_COURSE_TYPES             -- un cours a plusieurs types
  course_id       INT FK -> COURSES.id
  course_type_id  INT FK -> COURSE_TYPES.id
  PK (course_id, course_type_id)
```

La table de jointure remplace la colonne JSON `courses.tags`.

## Étapes

-   [ ] MVP 1 : table `course_types` + table de jointure, reprise des 19 types actuels et des types des cours existants dans `dump.sql`, service `CourseTypeService` (SQL et API). Le formulaire « Cours » (badges « Style »), le filtre « Tous les types » et la colonne « Types » du tableau lisent la table au lieu de `COURSE_TAGS` / `COURSE_TAG_CLASSES`.
-   [ ] MVP 2 : page back-office de gestion des types de cours (liste, ajout, modification, désactivation), sur le modèle des pages Cours et Abonnements.
-   [ ] Autre : mettre à jour `docs/DataDiagramV2.mmd`.

## Critères d'acceptation

-   [ ] Un type de cours a au minimum un libellé (obligatoire, unique, 50 caractères maximum) et une couleur.
-   [ ] Les badges des types (formulaire, tableau des cours) utilisent la couleur enregistrée, avec un texte lisible : contraste WCAG AA (4,5:1) entre le texte et le fond.
-   [ ] Le filtre « Tous les types » de la page Cours liste les types de la table.
-   [ ] Un type déjà utilisé par un cours ne peut pas être supprimé, seulement désactivé ; un type désactivé n'est plus proposé pour un nouveau cours mais reste affiché sur les cours existants.
-   [ ] Les cours existants gardent leurs types après la reprise des données.
-   [ ] `COURSE_TAGS`, `COURSE_TAG_CLASSES` et la colonne `courses.tags` sont supprimés.

## Référence au cas d'utilisation

-   **Module concerné :** Cours
-   **Rôle concerné :** Patron / Gérant
