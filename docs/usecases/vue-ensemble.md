# Cas d'utilisation — vue d'ensemble

Application **Kinetik**. Acteurs et cas issus du cahier des charges. **Payer** inclut le service de paiement. **Analyse IA** (MVP etape 2) etend **Suivre son activite sportive** et inclut le service IA. Les services sont hors du perimetre **Kinetik**.

```mermaid
flowchart TB
    subgraph acteurs [Acteurs]
        direction LR
        patron((Patron))
        gerant((Gerant))
        professeur((Professeur))
        membre((Membre))
    end

    subgraph kinetik [Kinetik]
        direction TB
        users[Gerer les utilisateurs]
        fiches[Gerer les fiches membres]
        materiel[Gerer le materiel]
        salles[Gerer les salles]
        cours[Gerer les cours et le planning]
        compta[Consulter la comptabilite]
        stats[Consulter les statistiques]
        reserver[Choisir et reserver un cours]
        payer[Payer]
        suivi[Suivre son activite sportive]
        analyseIA[Analyse IA]
        users -.->|include| fiches
        analyseIA -.->|extend| suivi
    end

    subgraph services [Services externes]
        direction LR
        servicePaiement((Service de paiement))
        serviceIA((Service IA))
    end

    patron --> users
    patron --> materiel
    patron --> salles
    patron --> cours
    patron --> compta
    patron --> stats

    gerant --> users
    gerant --> materiel
    gerant --> salles
    gerant --> cours

    professeur --> salles
    professeur --> cours

    membre --> reserver
    membre --> payer
    membre --> suivi

    payer -.->|include| servicePaiement
    analyseIA -.->|include| serviceIA
```
