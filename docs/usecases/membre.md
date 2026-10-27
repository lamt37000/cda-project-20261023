# Cas d'utilisation — membre

Le membre choisit un cours et le réserve, paie, et suit son activité sportive. Le paiement passe par un **service de paiement** externe. Le suivi sportif de base **n'exige pas** l'IA ; **Analyse IA** (MVP étape 2) **étend** ce suivi et **inclut** le **service IA**. Le membre a 16 ans ou plus.

Trois périmètres distincts : **Acteurs**, **Kinetik**, **Services externes**. Les services sont des acteurs secondaires (cercle), en dehors de Kinetik.

```mermaid
flowchart TB
    subgraph acteurs [Acteurs]
        membre((Membre))
    end

    subgraph kinetik [Kinetik]
        direction TB
        reserver[Choisir et reserver un cours]
        payer[Payer]
        suivi[Suivre son activite sportive]
        analyseIA[Analyse IA]
        analyseIA -.->|extend| suivi
    end

    subgraph services [Services externes]
        direction TB
        servicePaiement((Service de paiement))
        serviceIA((Service IA))
    end

    membre --> reserver
    membre --> payer
    membre --> suivi

    payer -.->|include| servicePaiement
    analyseIA -.->|include| serviceIA
```
