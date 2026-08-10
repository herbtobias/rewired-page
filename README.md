# Rewired – Sektion Eins: Lernkurs

Eine statische, passwortgeschützte Lernwebseite zu **Sektion Eins „Die Transformations-Roadmap
erstellen“** aus *Rewired: McKinseys Playbook, wie führende Unternehmen mit Technologie und KI
gewinnen* (2. Auflage, Eric Lamarre, Kate Smaje, Rob Levin).

Der Inhalt der Sektion (Einleitung und Kapitel 1–7) ist zum Lernen aufbereitet: in Kapitel gegliedert,
mit Lernzielen, Faustregeln, Fallstudien und Selbstcheck-Karten – und am Ende einer Lernabfrage.

## Passwortschutz

Die veröffentlichte `index.html` enthält **keinen** Klartext, sondern nur:

- eine kleine Login-Seite,
- den mit **AES-256-GCM** verschlüsselten Rest der Anwendung.

Der Schlüssel wird beim Öffnen im Browser aus dem eingegebenen Passwort abgeleitet
(**PBKDF2-SHA256, 310.000 Runden**, zufälliges Salt). Ohne das Passwort sind weder Kapiteltexte
noch Quizantworten aus dem Quelltext lesbar – auch nicht über „Seitenquelltext anzeigen“.

Damit funktioniert der Schutz auf jedem statischen Hoster, auch auf GitHub Pages
(dort wird `.htaccess` grundsätzlich ignoriert).

> **Restrisiko:** Wer die Datei herunterlädt, kann offline Passwörter durchprobieren. Die hohe
> Iterationszahl macht das teuer, ersetzt aber kein starkes Passwort. Für echte Zugangskontrolle
> eignen sich Cloudflare Access oder serverseitiges Basic Auth (siehe `.htaccess`).

## Aufbau

```
index.html      verschlüsselte, veröffentlichte Fassung  ← wird generiert
build.mjs       Build-Skript (bündelt + verschlüsselt)
.htaccess       Basic Auth für klassische Apache-Webspaces (Alternative)
src/            Klartextquelle – nicht im Repo (.gitignore)
  index.html
  assets/styles.css
  assets/quiz-data.js
  assets/app.js
```

Die Quelle unter `src/` ist bewusst von der Versionierung ausgenommen: Sie enthält genau die
Inhalte, die geschützt werden sollen. **Lege dafür ein eigenes Backup an** – im Repo liegt sie nicht.

## Bearbeiten und neu bauen

Änderungen immer in `src/` vornehmen, danach neu verschlüsseln:

```bash
PAGE_PASSWORD='dein-passwort' node build.mjs
```

Ohne die Umgebungsvariable fragt das Skript das Passwort interaktiv ab. Es bündelt CSS und JS in
`src/index.html` zu einem Dokument, verschlüsselt es und schreibt die neue `index.html` im Root.
Ein Passwortwechsel besteht schlicht darin, mit einem anderen Passwort neu zu bauen.

Zum Testen ohne Verschlüsselung lässt sich `src/index.html` direkt im Browser öffnen.

## Inhalt

| Kapitel | Thema |
|---|---|
| 0 | Überblick – die fünf „Sünden“ der Tech- & KI-Transformation |
| 1 | Inspiriert, ausgerichtet und startklar: die Arbeit mit dem Führungsteam |
| 2 | Die Ökonomie von Tech- & KI-Transformationen |
| 3 | Geschäftsdomänen statt Anwendungsfälle |
| 4 | Business-Verantwortliche führen die Neuerfindung ihrer Domäne (DVD-Prozess) |
| 5 | Workflows mit agentischer KI neu denken |
| 6 | Fähigkeiten aufbauen: Talente, Build vs. Buy, Partnerschaften |
| 7 | Die ultimative Mannschaftssportart: die Rollen der C-Suite |
| Σ | Zeit zum Nachdenken – Kernaussagen und Selbstbewertung |

## Funktionen

- **Kapitelnavigation** mit Fortschrittsanzeige; abgehakte Kapitel werden lokal gespeichert
- **Lernziele, Faustregeln, Fallstudien, Management-Tipps** als eigene Bausteine
- **Selbstcheck-Karten** pro Kapitel zum Abfragen aus dem Gedächtnis
- **Lernabfrage**: 25 Fragen, bei jedem Durchgang neu aus einem Pool von 35 gezogen und gemischt,
  mit garantierter Abdeckung aller Kapitel. Single- und Mehrfachauswahl, Auswertung je Kapitel,
  Erklärung zu jeder Frage und Rücksprung ins passende Kapitel.
- Light- und Dark-Mode, responsiv, ohne externe Abhängigkeiten

Fortschritt und Antworten werden ausschließlich lokal im Browser (`localStorage`) gespeichert.

## Hinweis

Private Lernaufbereitung der Buchinhalte; sie ersetzt nicht die Lektüre des Originals.
Alle Rechte am Originalwerk liegen bei McKinsey & Company und John Wiley & Sons, Inc.
