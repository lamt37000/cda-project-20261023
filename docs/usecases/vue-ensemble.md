# Cas d'utilisation — vue d'ensemble

Application **Kinetik**. Acteurs et cas issus du cahier des charges. **Payer** inclut le service de paiement. **Analyse IA** (MVP etape 2) etend **Suivre son activite sportive** et inclut le service IA.

```mermaid
flowchart LR
    patron((Patron))
    gerant((Gerant))
    professeur((Professeur))
    membre((Membre))
    servicePaiement[[Service de paiement]]
    serviceIA[[Service IA]]

    subgraph kinetik [Kinetik]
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
        payer -.->|include| servicePaiement
        analyseIA -.->|extend| suivi
        analyseIA -.->|include| serviceIA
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
```
