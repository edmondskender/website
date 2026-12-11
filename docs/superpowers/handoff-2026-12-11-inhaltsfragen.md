# Handoff – Inhaltsfragen (Stand 2026-12-11, nach dem Deploy)

Diese Datei ist für einen neuen Agenten mit frischem Kontext. Sie ersetzt `handoff-2026-12-11.md`, die beim Stand nach Task 7 stehen geblieben ist.

## Auftrag

- Kläre die offenen Inhaltsfragen unten **mit Edmond**, eine nach der anderen. Er entscheidet, du setzt um. Nichts raten und keine Zahlen „glätten“.
- **Antworte auf Deutsch.** Die Website-Texte bleiben Englisch.
- **Nicht pushen ohne Edmonds ausdrückliches OK.** Ein Push auf `main` veröffentlicht die Seite sofort (siehe unten).
- Am Ende: sagen, was geändert wurde, Vorschau im Browser-Bereich zeigen, Kontextverbrauch nennen.

## Stand

- Plan `docs/superpowers/plans/2026-12-11-portfolio-website.md` ist vollständig umgesetzt (Tasks 1–9), Gesamt-Review gelaufen, alle Befunde und Minors behoben.
- **Live:** https://edmondskender.netlify.app – Netlify-Projekt `edmondskender` (Team `skender-edmond`).
- **Repo:** `github.com/edmondskender/website` (privat), Branch `main`, Remote `origin`. Netlify baut und veröffentlicht **jeden Push auf `main` automatisch**. Build-Einstellungen kommen aus `netlify.toml` (`npm run build`, `dist`, Node 24); die alten Werte in der Netlify-Oberfläche (yarn, `build`, Node 22) werden davon überschrieben.
- Das alte Website-Repo (204 Commits, Stand `12990c8`) ist per Force-Push ersetzt worden und liegt vollständig als Mirror in `~/backups/website-2025-08.git`. Der alte Deploy vom 24.08.2025 ist in Netlify unter „Deploys“ noch vorhanden.
- Der SDD-Workspace `.superpowers/sdd/…` ist gelöscht; der Ledger existiert nicht mehr. Die Historie steht in `git log`.

## Die offenen Inhaltsfragen

Quellen zum Nachsehen (alle git-ignoriert, lokal in `referenzen/`): `cv_edmond_skender.pdf`, `Arbeitszeugnis_Inova.pdf`, `Arbeitszeugnis_UKR.pdf`, die BMW-Zeugnisse und die BMW-Beurteilung. PDFs per PyMuPDF lesen: `.venv/bin/python -I -c "import pymupdf,sys; print(''.join(p.get_text() for p in pymupdf.open(sys.argv[1])))" <datei>`. **Keine Adresse, Telefonnummer oder Geburtsdaten aus diesen Quellen in getrackte Dateien übernehmen.**

### 1. Abgeleitete Projekt-Jahreszahlen

Die Jahre haben keine exakte Quelle, sie sind aus Repo- bzw. Datei-Daten abgeleitet:

| Projekt | Datei | Wert | Herleitung |
|---|---|---|---|
| Schula | `src/content/projects/schula-handwriting.md` | `'2025'` | Team-Repo erstellt 04/2025 |
| Custom Image Class in C++ | `src/content/projects/cpp-image-class.md` | `'2024'` | Repo `image-cpp` von 12/2024 |
| CIFAR-10 – MLP vs. CNN | `src/content/projects/cifar10-mlp-vs-cnn.md` | `'2026'` | Datei-Daten in Drive, M.Sc.-Kurs |
| Food-Waste Recommender | `src/content/projects/food-waste-recommender.md` | `'2026'` | Datei-Daten in Drive |
| Gitea → GitLab | `src/content/projects/gitea-gitlab-migration.md` | `'2025'` | fällt in die Inova-Zeit |

Edmond fragen: Stimmen die Jahre? Reine Jahreszahlen im YAML **immer quoten** (`period: '2025'`), sonst bricht das Schema.

### 2. Schula als „Team project“

`schula-handwriting.md`: `org: Team project`, Link auf das Team-Repo `github.com/DominikHommer/Schula`. Der Text stellt Edmonds Teil aus dem CV in den Vordergrund (YOLO-Erkennung durchgestrichener Wörter). Fragen: Ist „Team project“ richtig (oder z. B. Kurs-/Hochschulprojekt)? Beschreibt der Text seinen Anteil korrekt? Ist der Link auf das fremde Repo in Ordnung?

### 3. Kein Link beim CIFAR-Projekt

`cifar10-mlp-vs-cnn.md` hat keine `links`. Das öffentliche Repo `MLP-Pytorch` ist eine binäre Klassifikation, nicht CIFAR-10; die Präsentation in Drive war leer. Fragen: Gibt es ein passendes Repo oder Material zum Verlinken, oder bleibt es ohne Link?

### 4. Inova-Startdatum

`src/data/experience.ts`, Eintrag „Working Student, System Engineering“: `period: '03/2025 – 09/2025'` laut CV. Das Inova-Zeugnis nennt den 01.04.2025 als Beginn. Fragen: 03/2025 oder 04/2025? Gegebenenfalls auch im CV-PDF prüfen (siehe unten).

### 5. „Expected grade: 2.0“ beim B.Sc.

`src/data/experience.ts`, Eintrag „B.Sc. Artificial Intelligence and Data Science“: `period: '10/2022 – 09/2026'`, `text: 'Expected grade: 2.0 (German scale).'`. Der Zeitraum ist inzwischen vorbei (heute 12/2026). Fragen: Gibt es die Endnote? Soll sie genannt werden, und wenn ja, wie? Oder die Note ganz weglassen?

### Optional ansprechen, falls Zeit ist

- **Witt-Projekt** (`witt-email-topic-modeling.md`) ist `draft: true` und damit nirgends sichtbar; die Werkstudentenstelle steht aber im Werdegang. Soll das Projekt veröffentlicht werden? Dann `draft` entfernen; die E2E- und Dist-Tests prüfen ausdrücklich, dass Witt **nicht** erscheint, und müssen mit angepasst werden (`tests/e2e/home.spec.ts`, `tests/e2e/pages.spec.ts`, `tests/dist/dist.test.ts`). Mit Witt sind es 5 Karten; `isWideCard` macht die letzte dann automatisch breit, und der Filter `nlp` erscheint als neuer Wolken-Cluster → OG-Bild neu erzeugen (`node scripts/og-image.ts`).
- **Eigene Domain** (z. B. `.de`, etwa 1 €/Monat): Edmond fand die Idee interessant, aber nicht entschieden. Bei Umstellung `site` in `astro.config.mjs`, `SITE_URL` in `tests/dist/dist.test.ts`, `public/robots.txt` und die URL in `scripts/og-image.ts` ändern, OG-Bild neu erzeugen.

## Wenn sich etwas ändert, das auch im CV steht

Stand 2026-12-11 spät: Beide CVs entstehen aus den Website-Daten. `scripts/cv-data.ts` liest `src/data/{site,experience,skills,cv}.ts` und die Projektdateien, `scripts/build_cv.py` setzt daraus die PDFs (Geist). Jedes lokale `npm run build` baut sie vorher neu (`prebuild` → `scripts/cv.ts`): Englisch nach `public/cv-edmond-skender.pdf`, Deutsch git-ignoriert nach `referenzen/cv_edmond_skender_de.pdf`, plus Kopien laut git-ignorierter `referenzen/cv-copy.txt`. Netlify hat kein `.venv` und nimmt die committete PDF, also nach Änderungen die neu gebaute PDF mitcommitten (`npm run test:cv` schlägt sonst fehl).

- Werdegang: `src/data/experience.ts` (`cv` = CV-Bullets, `de` = deutsche Fassung).
- Projekte auf dem CV: `src/data/cv.ts` (Reihenfolge, Stack, deutsche Texte); Titel, Zeitraum und Summary kommen aus der Projektdatei.
- Skills: `src/data/skills.ts` (`de` je Gruppe und Sprache).
- Fehlt ein deutscher Text, bricht der Build mit einer Liste ab.

Eine private Fassung mit weiteren Kontaktdaten nur nach `referenzen/`: `.venv/bin/python -I scripts/build_cv.py referenzen/<datei>.pdf [--lang de] --contact "<zeile>"`.

## Prüfen und veröffentlichen

Jeder Bash-Aufruf braucht `source ~/.nvm/nvm.sh`. Volle Suite (alles muss grün sein):

```
bash -c "timeout 240 npx astro check && npm run build && npx vitest run tests/unit tests/cv tests/dist && npx playwright test"
```

Stand jetzt: astro check 0 Fehler/0 Warnungen, Vitest 60/60, Playwright 17/17.

Vorschau: `preview_start` mit name `preview` (astro preview auf :4321, liefert `dist`, also vorher `npm run build`).

Commit lokal, dann Edmond fragen. Erst nach seinem OK:

```
git grep -nEf <(grep -v '^#' .private-patterns)   # einziger erlaubter Treffer: public/cv-edmond-skender.pdf (Glyph-ID in der Schrifttabelle, kein Text)
git push
```

Danach Deploy in Netlify (`https://app.netlify.com/projects/edmondskender/deploys`) abwarten und die Live-Seite prüfen: die geänderten Stellen, `/`, eine `/work/…`-Seite, CV-Download, `/does-not-exist` → 404.

## Stolperfallen

- **Private Muster** stehen nur in der git-ignorierten `.private-patterns`. Nie in getrackte Dateien, Tests oder Commit-Messages schreiben.
- `npx astro check` immer mit `timeout 240`. **Nie `pkill -f "astro …"`** – trifft die eigene Shell.
- Astro 7 erlaubt nur **einen** Preview-Server pro Projekt; Playwright nutzt `:4321` mit `reuseExistingServer`.
- Playwright ist auf `1.65.2` gepinnt (passt zum gecachten Chromium). Nicht hochziehen.
- Der Browser-Bereich zeigt PDFs nicht an, sondern lädt sie herunter. PDFs per PyMuPDF als PNG rendern.
- Git nutzt für GitHub die Anmeldung von `gh` (`gh auth setup-git` wurde beim Deploy ausgeführt).
- Der blinkende Cursor bei `ES_` bleibt (Edmonds Wunsch).
