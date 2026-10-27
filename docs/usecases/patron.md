# Cas d'utilisation — patron

Le patron pilote toute la salle : utilisateurs, matériel, salles, cours, comptabilité et statistiques.

```mermaid
flowchart LR
    patron((Patron))

    subgraph kinetik [Kinetik]
        users[Gerer les utilisateurs]
        fiches[Gerer les fiches membres]
        materiel[Gerer le materiel]
        salles[Gerer les salles]
        cours[Gerer les cours et le planning]
        compta[Consulter la comptabilite]
        stats[Consulter les statistiques]
        users -.->|include| fiches
    end

    patron --> users
    patron --> materiel
    patron --> salles
    patron --> cours
    patron --> compta
    patron --> stats
```
