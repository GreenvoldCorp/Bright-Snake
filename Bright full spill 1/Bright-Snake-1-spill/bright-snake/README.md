# BRIGHT SNAKE – Festival Arena (versjon 1.0)

Et fullstendig nettleserspill: Snake satt til en festivalarena med levende publikum, lydreaktive høyttalere og lys.

## Start spillet
1. Pakk ut hele ZIP-filen (behold mappestrukturen). Leveres den i tre deler (spill + to musikkdeler), pakk alle tre ut i samme mappe – de legger seg i `bright-snake/`.
2. Dobbeltklikk **index.html** (Chrome eller Edge). Ingen server eller installasjon trengs.
3. Trykk **SPILL NÅ**. Musikken starter først etter at du har trykket (nettleserens regler for lyd).

## Kontroller
| Tast | Funksjon |
|---|---|
| Piltaster / WASD | Styr Bright |
| P (eller Esc) | Pause / fortsett |
| R | Start på nytt (uten å laste siden på nytt) |
| Mellomrom / Enter | Start / prøv igjen / fortsett |
| M | Musikk av/på |

## Regler
- **Samle (grønn markering):** sprøyte, pille, kniv → poeng (+100, kombobonus), slangen blir lengre, farten øker.
- **Unngå (rød markering):** salat, bok, vann → ett feilpoeng (−25 poeng), ingen forlengelse.
- **Game Over:** 3 feil, kollisjon med vegg eller egen kropp.
- Det finnes alltid minst én positiv gjenstand. Negative gjenstander forsvinner etter en stund.
- Highscore og musikkinnstillinger (volum, shuffle, sist spilte sang) lagres lokalt i nettleseren.

## Musikk
Alle åtte sanger ligger i `assets/music/`. Spilleren (nederst) har start/stopp, forrige/neste, shuffle, volum, søkelinje og spilleliste (klikk på sangtittelen). Neste sang spilles automatisk. Musikken fortsetter under pause.

Høyttalere, lys, EQ og publikum reagerer på bass/mellomtone/diskant:
- **Åpnet via http(s)** (f.eks. `python -m http.server`): live-analyse med Web Audio `AnalyserNode`.
- **Åpnet direkte fra fil (`file://`)**: Chrome/Edge tillater ikke Web Audio-analyse av lokale filer (og ville gjort lyden stum). Da brukes en forhåndsberegnet analyse (`js/analysis-data.js`, laget med `tools/analyze_music.py`) som synkroniseres mot avspillingstiden. Lyden spilles uansett vanlig.

## Prosjektstruktur
```
index.html
css/style.css
js/    config, utils, game (snake-motor), assets, items, fx, audio, bright, crowd, arena, ui, main
assets/characters/  Bright (portrett)
assets/crowd/       sju personer, delt i hode- og kroppslag
assets/music/       åtte sanger
assets/ui/          favicon
tools/              byggeskript for sprites/analyse + enhetstest av motoren (ikke nødvendig for å spille)
```
Mekanikk (`game.js`, ren logikk), grafikk (`bright.js`, `items.js`, `arena.js`, `crowd.js`, `fx.js`), lyd (`audio.js`) og UI (`ui.js`, `style.css`) er adskilt.

## Om figurene
- Alle ansikter er de originale bildene dine – bakgrunnen er fjernet automatisk (GrabCut) og kontrollert visuelt; ingen ansikter er generert.
- Bright har bare ett frontbilde. Retning vises derfor med lett skråstilling/forskyvning av hodet, ikke ekte profilbilder. Tilstandene (normal, glad, overrasket, spiser, game over) er laget ved å åpne kjeven fra selve portrettet og legge på effekter. Med egne profilbilder kan retningene forbedres.
- Publikum står «bak rekkverket»: nedre del av hver figur fades ut. Armene som vinkes/pumpes er tegnet i spillet (bildene har ikke separate armer), unntatt på Selfie og Hanna.

## Testing (kjørt i Chromium via Playwright, `file://`)
Motor: 15 enhetstester (`node tools/test_engine.js`). Ende-til-ende: kontroller, pause, restart uten reload, alle tre Game Over-årsaker, alle seks gjenstander, highscore etter reload, musikkspiller (alle 8 sanger laster, neste/forrige, shuffle, volum, autospill), lydnivå-reaksjon, publikumsanimasjon, ingen konsollfeil.

**Ikke testet:** live-analyse over http (kun koden er skrevet), Edge, ekte lydutgang (hørt av et menneske), ytelse på ekte GPU. I testmiljøet uten GPU gikk spillet i ca. 30 bilder/s; på en vanlig PC forventes mer, men dette er ikke målt.
