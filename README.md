# Vloot van het NLDD Designsysteem

Brengt repositories die [`@nldd/design-system`](https://github.com/NederlandseDigitaleDienst/design-system) gebruiken naar elke nieuwe versie, met een pull request per repository: de nieuwe versie, de fixes die zeker zijn en een lijst van wat er nog te doen is.

Een workflow kijkt elke dag of er een release is: een release die iets kan breken gaat binnen een dag uit, de kleinere van de week gaan op maandag. Het werk per repository doet de [action van het designsysteem](https://design.digitaledienst.overheid.nl/handleidingen/upgraden/), dezelfde die een team in een eigen workflow kan zetten.

## Welke repositories

<!-- fleet:start -->
| Repository | Agent | Beelden |
| --- | --- | --- |
| [DigiGilde/handboek](https://github.com/DigiGilde/handboek) | ja | ja |
| [DigiGilde/toon](https://github.com/DigiGilde/toon) | ja | als de agent vindt hoe de site bouwt |
| [DigiGilde/waggle](https://github.com/DigiGilde/waggle) | ja | als de agent vindt hoe de site bouwt |
| [MinBZK/par-dpia-form](https://github.com/MinBZK/par-dpia-form) | ja | als de agent vindt hoe de site bouwt |
| [NederlandseDigitaleDienst/bouwmeester](https://github.com/NederlandseDigitaleDienst/bouwmeester) | ja | als de agent vindt hoe de site bouwt |
| [NederlandseDigitaleDienst/NeRDS](https://github.com/NederlandseDigitaleDienst/NeRDS) | ja | ja |
| [RijksICTGilde/wies](https://github.com/RijksICTGilde/wies) | ja | als de agent vindt hoe de site bouwt |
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

Een fout in de regel faalt in je pull request.

### Afmelden

Haal de regel weer weg, of haal de app van je repository. Haal daarna in je eigen repository de uitzondering voor `@nldd/design-system` weg uit de configuratie van Dependabot of Renovate. De eerste pull request zette die erin, en zolang ze er staat, hoogt niets het pakket nog op.

De vloot is alleen voor openbare repositories, want de logs en de beelden van een ronde zijn openbaar. Een besloten repository gebruikt de action in een eigen workflow.

## Wat de app mag

| Recht | Waarvoor |
|---|---|
| Inhoud, schrijven | De branch `nldd/design-system-upgrade` pushen, en de beelden van voor en na op `refs/nldd/pictures` |
| Pull requests, schrijven | De pull request openen, bijwerken of sluiten, op concept zetten, en de reacties eronder |
| Workflows, schrijven | Een versie bijwerken die in een workflow staat, zoals de versie in een `npx`-regel |
| Issues, schrijven | Bevindingen melden bij het designsysteem. Een GitHub App heeft overal dezelfde rechten, dus je geeft dit ook op jouw repository. De vloot gebruikt het daar niet |
| Metadata, lezen | Dit vraagt elke app |

De app heeft geen webhook en luistert naar niets in je repository. Hij doet alleen iets in een ronde van de vloot. Hij schrijft op die ene branch en op de ref met beelden, en je main raakt hij niet aan. Staat de agent aan, dan krijgt die het token van de app niet: hij werkt in een kloon zonder token, en de push gebeurt in een stap na hem.

## Wat de agents vinden

Kan een upgrade niet goed doordat het designsysteem iets niet kan, dan schrijft de agent dat op en opent de vloot er zelf een issue voor, op naam van de app. Eén job meldt na de ronde alles samen: één issue per probleem, met het label `uit-upgrade`, en `blocking` als het een upgrade tegenhoudt. Een issue noemt geen app. Vond een andere app hetzelfde, dan komt het als reactie bij het issue dat er al is. Was dat al als opgelost gesloten, dan gaat het weer open. Per ronde komen er hooguit vijf nieuwe issues bij; de rest wacht op een volgende ronde.

Noemt een bevinding de app, dan meldt de vloot haar niet. In de pull request staat dan een link die het issue ingevuld opent. Lees het na en open het.

Dit staat aan met de variabele `NLDD_FLEET_FINDINGS` op `fleet`. Zonder die waarde krijgt elke bevinding zo'n link en opent een mens het issue.

Wat een bevinding is en hoe een issue haar terugvindt, bepaalt de action. Daarom haalt `scripts/fetch-action.mjs` die op, op de commit waarmee `upgrade.yml` draait, en leest `scripts/file-issues.mjs` het daar.

## Beheer

### Inrichten

- Een environment `fleet` die alleen `main` mag gebruiken, met de secrets `NLDD_FLEET_APP_KEY` en `CLAUDE_CODE_OAUTH_TOKEN` of `ANTHROPIC_API_KEY`. Met de sleutel van de app kan een run pushen naar elke repository waar de app op staat.
- De variabelen `NLDD_FLEET_APP_CLIENT_ID` en `NLDD_FLEET_APP_ID`.
- De app op deze repository, want hij opent de pull request van een aanmelding, zodat de controle erop draait. En op `design-system`, voor het melden van issues.
- Een label `fleet`. Zonder dat label doet het formulier niets.
- Bescherming op `main`, met een review en met `validate` als verplichte controle. Wie daar iets op zet, kan bij de sleutels.

De dagelijkse run staat aan, met de variabele `NLDD_FLEET_AUTOMATIC` op `true`. Laat dat zo: bij een team dat zijn eerste pull request heeft gemerged, hoogt Dependabot het pakket niet meer op, en zonder dagelijkse run doet niemand het. Een beheerder kan een ronde ook met de hand starten, onder Actions, **Upgrade the fleet**, zo nodig voor één repository.

GitHub zet een geplande workflow uit als er 60 dagen niets op de repository gebeurt. De pull requests van Dependabot voor een nieuwe action houden hem in de praktijk wakker als je ze merget. Kreeg niemand iets na een release, kijk dan onder Actions of de workflow nog aan staat.

### De action bijwerken

`upgrade.yml` noemt de action met een commit en de release erachter: `@<commit> # v<versie>`. Een tag kan verschuiven, en de action draait met de sleutel van de app. Neem de commit van de tag zelf (`git ls-remote https://github.com/NederlandseDigitaleDienst/design-system refs/tags/v<versie>`), dus de `chore(release)`-commit en niet die van de pull request. Alleen dan volgt Dependabot de releases. `npm run check:pin` controleert het.

Dependabot opent een pull request voor een nieuwe release. Probeer die eerst op één repository voor je hem merget. De versie waar de repositories heen gaan is altijd de nieuwste op npm, ook als de action nog op een oudere staat.

### Ontwikkelen

```bash
npm run action     # haalt de action op in design-system/
npm test
npm run check:pin  # controleert of de commit van de action bij haar release hoort
npm run check      # controleert fleet.json en schrijft de lijst hierboven
```

Er zijn geen afhankelijkheden, alleen Node 24.

## Licentie

[EUPL-1.2](./LICENSE)
