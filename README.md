# Climo

App meteo su misura per Android: adesso, ora per ora (48 ore), 14 giorni, allerte, vento, UV, alba e tramonto, qualità dell'aria e pollini. Più città e posizione attuale facoltativa. Schede da accendere, spegnere e riordinare; stile scelto al primo avvio.

**[Scarica l'APK »](https://github.com/wolve666/climo/releases/latest)**

## Struttura
```
www/index.html        Schermate (versione APPV in cima)
www/css/app.css       Grafica, temi, sfondi animati
www/js/base.js        Nome app, repository, memoria, navigazione e tasto indietro
www/js/icone.js       Icone meteo disegnate (offline)
www/js/cielo.js       Cielo vivo animato (colori dell'ora reale, nuvole, pioggia, neve, lampi)
www/fonts/            Carattere Inter (incluso, funziona offline)
www/js/meteo.js       Motore: Open-Meteo, cache, ricerca città, GPS
www/js/schede.js      Le schede: una voce per ogni blocco della schermata
www/js/app.js         Configurazione, home, impostazioni, aggiornamenti
native/               Codice Android: download e installazione aggiornamenti
.github/workflows/    Compila, firma e pubblica l'APK
```

## Aggiungere una scheda
In `www/js/schede.js` aggiungi una voce a `SCHEDE` (nome, desc, disegna) e il suo id in `ORDINE_BASE`. Chi ha già l'app la trova in fondo all'elenco, spenta.

## Aggiornare l'app
Alza `APPV` in `www/index.html` e carica i file: GitHub Actions compila e pubblica la release `v<APPV>`. L'app la trova da sola, scarica l'APK con la barra di avanzamento e apre l'installatore.

Segreti del repository (*Settings → Secrets and variables → Actions*): `KEYSTORE_B64` e `KEYSTORE_PASS`. La chiave è dedicata a questa app: conservala fuori dal repository.

Previsioni: consenso di 7 modelli (ItaliaMeteo ICON-2I, ECMWF IFS, ECMWF AIFS a intelligenza artificiale, DWD ICON, Météo-France, UK Met Office, NOAA GFS) con mediana e voto pesati; probabilità di pioggia da 115 scenari (ECMWF ENS e Google WeatherNext 2); allerte sul caso peggiore.
I widget applicano le stesse regole (`native/java/WidgetConsenso.java`): se cambi pesi o soglie in `consenso.js`, cambiali anche lì.
Schede spostabili tenendo premuto; settimana in colonne o in lista con le ore.

Temi: Chiaro scandinavo, Scuro cinematografico (cielo animato) o come il telefono. Unità °C/°F e km/h, m/s, mph.

Dati meteo: [Open-Meteo.com](https://open-meteo.com) (CC BY 4.0).
