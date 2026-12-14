# Rewired – Lernkurs

Eine statische, passwortgeschützte Lernwebseite zu allen sieben Sektionen aus *Rewired: McKinseys Playbook, wie führende Unternehmen mit Technologie und KI
gewinnen* (2. Auflage, Eric Lamarre, Kate Smaje, Rob Levin).

Jede Sektion (Kapitel 1–39) hat eine eigene Seite und ist zum Lernen aufbereitet: in Kapitel gegliedert,
mit Lernzielen, Faustregeln, Fallstudien und Selbstcheck-Karten – und am Ende einer Lernabfrage.

## Passwortschutz

Jede veröffentlichte Seite (`index.html`, `sektion-1.html` … `sektion-7.html`) enthält **keinen** Klartext, sondern nur:

- eine kleine Login-Seite,
- den mit **AES-256-GCM** verschlüsselten Rest der Anwendung.

Der Schlüssel wird beim Öffnen im Browser aus dem eingegebenen Passwort abgeleitet
(**PBKDF2-SHA256, 310.000 Runden**, zufälliges Salt). Ohne das Passwort sind weder Kapiteltexte
noch Quizantworten aus dem Quelltext lesbar – auch nicht über „Seitenquelltext anzeigen“.
Nach dem ersten Login wird der abgeleitete Schlüssel im Browser gemerkt, sodass alle Seiten ohne
erneute Eingabe öffnen. Jeder neue Build erzeugt ein neues Salt; danach ist ein neuer Login nötig.

Damit funktioniert der Schutz auf jedem statischen Hoster, auch auf GitHub Pages
(dort wird `.htaccess` grundsätzlich ignoriert).

> **Restrisiko:** Wer die Datei herunterlädt, kann offline Passwörter durchprobieren. Die hohe
> Iterationszahl macht das teuer, ersetzt aber kein starkes Passwort. Für echte Zugangskontrolle
> eignen sich Cloudflare Access oder serverseitiges Basic Auth (siehe `.htaccess`).

## Aufbau

```
index.html          Startseite mit Sektionsübersicht      ← generiert, verschlüsselt
sektion-1…7.html    je eine Seite pro Sektion             ← generiert, verschlüsselt
build.mjs           Build-Skript (bündelt + verschlüsselt alle Seiten)
.htaccess           Basic Auth für klassische Apache-Webspaces (Alternative)
src/                Klartextquelle – nicht im Repo (.gitignore)
  index.html, sektion-1.html … sektion-7.html
  assets/styles.css
  assets/app.js         Navigation, Fortschritt, Quiz-Logik
  assets/quiz-s1.js …   Fragenpool je Sektion
```

Die Quelle unter `src/` ist bewusst von der Versionierung ausgenommen: Sie enthält genau die
Inhalte, die geschützt werden sollen. **Lege dafür ein eigenes Backup an** – im Repo liegt sie nicht.

## Bearbeiten und neu bauen

Änderungen immer in `src/` vornehmen, danach neu verschlüsseln:

```bash
PAGE_PASSWORD='dein-passwort' node build.mjs
```

Ohne die Umgebungsvariable fragt das Skript das Passwort interaktiv ab. Es bündelt CSS und JS jeder
Seite unter `src/` zu einem Dokument, verschlüsselt es und schreibt die Ergebnisse in den Root.
Ein Passwortwechsel besteht schlicht darin, mit einem anderen Passwort neu zu bauen.

Zum Testen ohne Verschlüsselung lassen sich die Seiten unter `src/` direkt im Browser öffnen.

## Inhalt

| Sektion | Kapitel | Thema | Quiz |
|---|---|---|---|
| 1 | 1–7 | Die Transformations-Roadmap erstellen | 25 aus 35 |
| 2 | 8–11 | Ihre Talentbasis aufbauen | 18 aus 24 |
| 3 | 12–16 | Ein Betriebsmodell, das der Konkurrenz davonläuft | 20 aus 26 |
| 4 | 17–23 | Technologie für Geschwindigkeit und dezentrale Innovation | 22 aus 32 |
| 5 | 24–29 | Daten überall verankern | 20 aus 27 |
| 6 | 30–35 | Adoption und Skalierung – Ihre Kraftverstärker | 20 aus 26 |
| 7 | 36–39 | Geschichten der Transformationsreise (LATAM, Toyota, Freeport, DBS) | 16 aus 21 |

## Funktionen

- **Startseite** mit Fortschritt je Sektion, **Kapitelnavigation** mit Fortschrittsanzeige; abgehakte Kapitel werden lokal gespeichert
- **Lernziele, Faustregeln, Fallstudien, Management-Tipps** als eigene Bausteine
- **Selbstcheck-Karten** pro Kapitel zum Abfragen aus dem Gedächtnis
- **Lernabfrage je Sektion**: bei jedem Durchgang neu aus dem Fragenpool gezogen und gemischt,
  mit garantierter Abdeckung aller Kapitel. Single- und Mehrfachauswahl, Auswertung je Kapitel,
  Erklärung zu jeder Frage und Rücksprung ins passende Kapitel.
- Light- und Dark-Mode, responsiv, ohne externe Abhängigkeiten

Fortschritt und Antworten werden ausschließlich lokal im Browser (`localStorage`) gespeichert.

## Hinweis

Private Lernaufbereitung der Buchinhalte; sie ersetzt nicht die Lektüre des Originals.
Alle Rechte am Originalwerk liegen bei McKinsey & Company und John Wiley & Sons, Inc.
