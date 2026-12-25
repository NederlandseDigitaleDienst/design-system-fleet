# Vloot van het NLDD Designsysteem

Brengt repositories die [`@nldd/design-system`](https://github.com/NederlandseDigitaleDienst/design-system) gebruiken naar elke nieuwe versie, met een pull request per repository: de nieuwe versie, de fixes die zeker zijn en een lijst van wat er nog te doen is.

Elke ochtend kijkt een workflow of er een release is. Een release die iets kan breken gaat dezelfde dag uit, de kleinere van de week gaan op maandag. Het werk per repository doet de [action van het designsysteem](https://design.digitaledienst.overheid.nl/handleidingen/upgraden/), dezelfde die een team in een eigen workflow kan zetten.

## Welke repositories

<!-- fleet:start -->
| Repository | Agent | Beelden |
| --- | --- | --- |
| [NederlandseDigitaleDienst/bouwmeester](https://github.com/NederlandseDigitaleDienst/bouwmeester) | ja | als de agent vindt hoe de site bouwt |
| [NederlandseDigitaleDienst/NeRDS](https://github.com/NederlandseDigitaleDienst/NeRDS) | ja | ja |
<!-- fleet:end -->

## Aanmelden

1. Een eigenaar van je organisatie installeert de app [NLDD Designsysteem](https://github.com/apps/nldd-designsysteem) op de repository. Dat is ook de toestemming.
2. Vul [het formulier](https://github.com/NederlandseDigitaleDienst/design-system-fleet/issues/new?template=aanmelden.yml) in, of maak zelf een pull request die een regel toevoegt aan [`fleet.json`](./fleet.json), op alfabet, en draai `npm run check`.

```json
{ "repository": "jouw-organisatie/jouw-app", "agent": true }
```

| Veld | Betekenis |
|---|---|
| `repository` | De repository, als eigenaar/naam |
| `agent` | Een agent werkt de lijst af voordat de pull request opengaat. Standaard niet |
| `build` en `site` | Hoe je site bouwt vanaf een schone checkout, en naar welke map, voor beelden van voor en na |
| `sandbox` | Met `false` kunnen de opdrachten van de agent bij de sleutel van het model. Alleen voor een repository die de beheerders vertrouwen als hun eigen |

Een fout in de regel faalt in je pull request. Afmelden is de regel weghalen, of de app van je repository halen.

De vloot is alleen voor openbare repositories, want de logs en de beelden van een ronde zijn openbaar. Een besloten repository gebruikt de action in een eigen workflow.

## Wat de agents vinden

Kan een upgrade niet goed doordat het designsysteem iets niet kan, dan schrijft de agent dat op. Eén job meldt na de ronde alles samen bij het designsysteem: één issue per probleem, met het label `uit-upgrade`, en `blocking` als het een upgrade tegenhoudt. Een issue noemt geen app. Vond een andere app hetzelfde, dan komt het als reactie bij het issue dat er al is.

Wat een bevinding is en hoe een issue haar terugvindt, bepaalt de action. Daarom haalt `scripts/fetch-action.mjs` die op, op de commit waarmee `upgrade.yml` draait, en leest `scripts/file-issues.mjs` het daar.

## Beheer

### Inrichten

- Een environment `fleet` die alleen `main` mag gebruiken, met de secrets `NLDD_FLEET_APP_KEY` en `CLAUDE_CODE_OAUTH_TOKEN` of `ANTHROPIC_API_KEY`. Met de sleutel van de app kan een run pushen naar elke repository waar de app op staat.
- De variabelen `NLDD_FLEET_APP_CLIENT_ID` en `NLDD_FLEET_APP_ID`.
- De app op `design-system`, met het recht om issues te schrijven.
- Een label `fleet`. Zonder dat label doet het formulier niets.
- Onder Settings, Actions, General: GitHub Actions mag pull requests openen. Het formulier maakt er een.
- Bescherming op `main`, met een review. Wie daar iets op zet, kan bij de sleutels.

De dagelijkse run start pas een ronde als de variabele `NLDD_FLEET_AUTOMATIC` op `true` staat. Tot dan start een beheerder hem met de hand, onder Actions, **Upgrade the fleet**, zo nodig voor één repository.

### De action bijwerken

`upgrade.yml` noemt de action met een commit, want een tag kan verschuiven en de action draait met de sleutel van de app. Dependabot opent een pull request voor een nieuwe release. Probeer die eerst op één repository voor je hem merget. De versie waar de repositories heen gaan is altijd de nieuwste op npm, ook als de action nog op een oudere staat.

### Ontwikkelen

```bash
npm run action   # haalt de action op in design-system/
npm test
npm run check    # controleert fleet.json en schrijft de lijst hierboven
```

Er zijn geen afhankelijkheden, alleen Node 24.

## Licentie

[EUPL-1.2](./LICENSE)
