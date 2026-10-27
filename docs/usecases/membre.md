# Cas d'utilisation — membre

Le membre choisit un cours et le réserve, paie, et suit son activité sportive. Le paiement passe par un **service de paiement** externe. Le suivi sportif de base **n'exige pas** l'IA ; **Analyse IA** (MVP étape 2) **étend** ce suivi et **inclut** le **service IA**. Le membre a 16 ans ou plus.

```mermaid
flowchart LR
    membre((Membre))
    servicePaiement[[Service de paiement]]
    serviceIA[[Service IA]]

    subgraph kinetik [Kinetik]
        reserver[Choisir et reserver un cours]
        payer[Payer]
        suivi[Suivre son activite sportive]
        analyseIA[Analyse IA]
        payer -.->|include| servicePaiement
        analyseIA -.->|extend| suivi
        analyseIA -.->|include| serviceIA
    end

    membre --> reserver
    membre --> payer
    membre --> suivi
```
