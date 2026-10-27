# Cas d'utilisation — professeur

Le professeur gère ses cours et les salles associées, pour les membres.

```mermaid
flowchart LR
    professeur((Professeur))

    subgraph kinetik [Kinetik]
        salles[Gerer les salles]
        cours[Gerer les cours et le planning]
    end

    professeur --> salles
    professeur --> cours
```
