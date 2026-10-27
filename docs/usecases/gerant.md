# Cas d'utilisation — gérant

Le gérant assure la gestion courante. La comptabilité et les statistiques restent hors de son parcours.

```mermaid
flowchart LR
    gerant((Gerant))

    subgraph kinetik [Kinetik]
        users[Gerer les utilisateurs]
        fiches[Gerer les fiches membres]
        materiel[Gerer le materiel]
        salles[Gerer les salles]
        cours[Gerer les cours et le planning]
        users -.->|include| fiches
    end

    gerant --> users
    gerant --> materiel
    gerant --> salles
    gerant --> cours
```
