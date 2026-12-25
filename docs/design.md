# Portfolio-Website Edmond Skender – Design

Stand: 2026-12-11

## Zweck

Eine persönliche Website für Bewerbungen. Sie richtet sich an Arbeitgeber und Recruiter. Wer sie besucht, soll in etwa 30 Sekunden verstehen: Edmond ist **Data Scientist / ML / AI Engineer** und hat echte Praxisprojekte vorzuweisen. Danach soll die Person Kontakt aufnehmen oder den Lebenslauf herunterladen.

Die neue Seite ersetzt die alte Seite unter `edmondskender.netlify.app`. Die alte Seite war wie für Kunden geschrieben („Kostenlos beraten“, „Software Solutions“) und enthielt Platzhalterwerte („13 % Projekte abgeschlossen“).

## Ziele

- Die Positionierung als Data Scientist & ML Engineer ist sofort erkennbar.
- Ganz oben steht die Verfügbarkeit: *M.Sc. Data Science student – open to working student roles and selected full-time opportunities.*
- Die stärksten ML-Projekte stehen ganz vorne, jeweils mit Problem, Vorgehen, Ergebnis und Tech-Stack.
- Neue Projekte lassen sich leicht ergänzen: eine neue Markdown-Datei genügt, z. B. für Witt, das später nachgeliefert wird.
- Die Seite lädt schnell, funktioniert gut auf dem Handy und ist barrierearm.

## Nicht-Ziele

- Kein Blog und kein CMS, keine Logins, kein Backend. Einzige Ausnahme ist der Chat, siehe „Chat“ unten.
- Keine Kunden- oder Freelance-Ansprache.
- Keine Mehrsprachigkeit. Die Seite ist nur auf Englisch.

## Anti-Ziele (das wäre ein Misserfolg, auch wenn die Seite technisch funktioniert)

- Effekte lenken vom Inhalt ab: Animationen sind dezent, Text und Projekte stehen im Vordergrund.
- Erfundene Zahlen oder Kennzahlen. Es werden **nur belegbare Fakten** gezeigt.
- Private Daten auf der Seite: Adresse, Telefonnummer und Geburtsdatum erscheinen nicht. Ein Foto gibt es auch nicht. Ausnahme (von Edmond am 16.12.2026 bestätigt): Im GIF auf der Projektseite „Rock, Paper, Scissors“ ist er beim Spielen zu sehen.
- Vertrauliche Firmeninhalte, z. B. interne Daten von BMW oder Witt. Projekte werden nur auf der Ebene beschrieben, die schon im Lebenslauf oder auf der alten Seite öffentlich war.

## Ansätze (Technik)

| Ansatz | Abwägung |
|---|---|
| **Astro** – gewählt | Statische, sehr schnelle Seiten. Projekte als Markdown-Dateien (Content Collections). JavaScript nur dort, wo es gebraucht wird. Kostenlos auf Netlify. |
| Next.js | Verbreitet, aber für ein Portfolio überdimensioniert. Mehr Pflegeaufwand und mehr JavaScript. |
| Reines HTML/CSS | Kein Build-Schritt, aber Projektseiten und Layout müssten doppelt gepflegt werden. |
| Baukasten (Framer/Webflow) | Laufende Kosten, Bindung an die Plattform und kein Nachweis eigener Umsetzung. |
| Quarto/Streamlit | Passt zum Data-Science-Profil, aber der gewünschte Look lässt sich damit kaum umsetzen. |

Edmond hat sich nach dem Vergleich für **Astro** entschieden.

## Visuelle Richtung: „B – technisch & dunkel (AI-Lab)“

Edmond hat die Richtung aus den Mobbin-Referenzen gewählt (`referenzen/mobbin-referenzen.html`).

- **Farben:** Der Hintergrund ist fast schwarz, der Text hell. Es gibt **eine** Akzentfarbe für den Status-Punkt, Links, aktive Filter und Kennzahlen. *(Meine Entscheidung: ein kühles Grün-Cyan. Den genauen Ton legt der Entwickler fest, der Kontrast muss WCAG AA erfüllen.)*
- **Schrift:** Überschriften und Fließtext in einer klaren Sans-Serif. Daten, Tags, Kennzahlen und Labels in einer Monospace-Schrift. *(Meine Entscheidung: Geist Sans + Geist Mono, selbst gehostet. Es werden keine Google Fonts nachgeladen, das ist besser für den Datenschutz.)*
- **Referenzen:**
  - Hero: H2 (Framer-Portfolio) und H3 (Contra)
  - Projekte: P1 (Cloudstudio: Kacheln mit Nummer, Tags und Kennzahl) und P3 (Unseen: Filter-Chips)
  - Werdegang: E2 (Grok), aber **vertikal**, damit es auf dem Handy lesbar bleibt
  - Weitere Projekte: P4 (Locomotive: reine Textliste)
- **Grafik im Hero:** eine ruhige, leicht animierte Punktwolke. Sie erinnert an Embeddings und Clustering und ersetzt das Foto. Wenn `prefers-reduced-motion` gesetzt ist, ist sie statisch. Auf dem Handy wird sie verkleinert oder ausgeblendet. *(Meine Entscheidung, Edmond hat zugestimmt.)*

## Aufbau

### Startseite (One-Pager mit Anker-Navigation)

1. **Navigation:** Monogramm „ES“ und die Links work · experience · contact.
2. **Hero:** Name, „Data Scientist & ML Engineer“, „M.Sc. Data Science · Regensburg“, darunter eine Verfügbarkeitszeile mit Status-Punkt. Buttons: View work, CV ↓, dazu Icons für GitHub und LinkedIn.
3. **Selected Work:** große Kacheln mit Nummer, Titel, Kontext (Firma), Tags in Monospace und einer Kennzahl bzw. einem Fakt. Filter: all · computer vision · nlp · time series. Ein Klick öffnet die Detailseite.
4. **More Projects:** eine kompakte Textliste mit Name · Thema · Jahr und optionalem GitHub-Link.
5. **Experience:** vertikale Zeitleiste mit Zeitraum (mono), Rolle, Organisation, 1–2 Sätzen und dem Label work/education.
6. **Skills:** gruppiert nach ML & Data, Programming und Languages.
7. **What others say** *(von Edmond bestätigt)*: 2–3 kurze, sinngemäß übersetzte Zitate aus den Arbeitszeugnissen von BMW und UKR, jeweils mit Quelle.
8. **Contact:** E-Mail, LinkedIn und GitHub.
9. **Footer:** © und ein Link zum Quellcode, falls das Repo öffentlich ist.

### Projektdetailseiten (`/work/<slug>`)

Jede Seite hat dieselbe Struktur: Kontext (Organisation, Zeitraum, Rolle) → Problem → Vorgehen → Ergebnis/Wirkung → Tech-Stack → Links. Die Texte sind knapp und für schnelles Überfliegen geschrieben.

## Inhalte

**Selected Work** in dieser Reihenfolge:

| # | Projekt | Quelle | Filter |
|---|---|---|---|
| 01 | Rock, Paper, Scissors – End-to-End ML | GitHub `edmondskender/endtoendml` | computer vision |
| 02 | Dictation Cleanup – a Fine-tuned Local LLM | GitHub `edmondskender/diktat-aufraeumer` (README) | nlp |
| 03 | Topic Modeling of Customer E-Mails – Witt Gruppe | **Platzhalter**, Inhalt folgt vom Arbeitslaptop | nlp |
| 04 | Anomaly Detection for Conveyor Systems – BMW Group | alte Seite /projects/1, BMW-Zeugnis | time series |
| 05 | Real-time Computer Vision for Laparoscopic Surgery – UKR | alte Seite /projects/2, UKR-Zeugnis | computer vision |
| 06 | Schula – Detecting crossed-out words in handwriting | Lebenslauf, GitHub `DominikHommer/Schula` | computer vision |
| 07 | Bachelor Thesis – Overparameterization & Generalization | Lebenslauf, Google Drive | ml theory |
| 08 | CIFAR-10 – MLP vs. CNN | Lebenslauf | computer vision |

Das Witt-Projekt wird so lange **nicht veröffentlicht**, bis der Inhalt da ist (Entwurfs-Flag in der Markdown-Datei). Eine leere Kachel wird nicht angezeigt.

**More Projects:** Gitea → GitLab Migration Tool (Inova, alte Seite /projects/3), CIFAR-10 MLP vs. CNN, C++ Image Class (`image-cpp`), Food-Waste Recommender (Konzept).

**Experience** und **Skills** kommen 1:1 aus `referenzen/cv_edmond_skender.pdf`.

## Technik

- Astro mit Content Collections (`src/content/projects/*.md`) und Schema-Validierung der Frontmatter-Felder: title, org, period, tags, filter, metric, featured, order, draft, links.
- Styling mit reinem CSS und CSS-Variablen für die Design-Tokens. Kein UI-Framework.
- Interaktivität (Punktwolke, Filter) als kleine Vanilla-JS-Inseln.
- SEO: Title und Description, Open-Graph-Bild, `sitemap.xml`.
- Hosting auf Netlify. Die neue Seite ersetzt den Inhalt der bestehenden Seite `edmondskender.netlify.app`.

## Chat (ergänzt am 25.12.2026)

Unten rechts sitzt ein kleiner Bot, der Fragen zu Edmond beantwortet. Er ist die einzige Ausnahme von zwei Regeln dieser Seite: Er braucht einen Server, und der Browser fragt dafür eine fremde Adresse an.

- Die Verbindung entsteht erst, wenn jemand den Chat öffnet. Er öffnet sich nie von selbst.
- Der Server (Chat-API) liegt im eigenen Projekt `portfolio-chat`. Dort stehen auch Design und Entscheidungen.
- Die Adresse kommt aus der Umgebungsvariable `CHAT_API_URL`. Fehlt sie, wird die Seite ohne Chat gebaut.
- Die Datenschutzseite (`/privacy/`, `/de/privacy/`) beschreibt, welche Daten Website und Chat verarbeiten. Ihr Abschnitt zum Chat erscheint nur, wenn der Chat eingebaut ist.
- Antworten erscheinen als Text, nie als HTML. Klickbar werden nur Adressen, die zu Edmond gehören (`src/lib/chat-links.ts`).

## Dem Entwickler überlassen

Genauer Akzentton, Abstände, Animationsdetails der Punktwolke, Breakpoints, das OG-Bild und die genaue Formulierung der englischen Texte auf Basis der Quellen.

## Entscheidungen von Edmond (Freigabe-Runde)

- **CV-Download:** Für die Website wird eine eigene PDF-Version des Lebenslaufs erstellt, **ohne Adresse und Telefonnummer**. Grundlage ist `referenzen/cv_edmond_skender.pdf`. Die Kopfzeile enthält nur Name, Ort (Regensburg), E-Mail, GitHub und LinkedIn.
- **Kontakt:** E-Mail `skender.edmond@gmail.com`, LinkedIn `https://www.linkedin.com/in/edmond-skender-635807223`, GitHub `https://github.com/edmondskender`.
- **Zeugnis-Zitate:** Der Bereich „What others say“ wird aufgenommen, mit 2–3 kurzen, sinngemäß übersetzten Zitaten von BMW und UKR. Er muss leicht entfernbar sein (eigene Datendatei, die Section wird nur angezeigt, wenn Einträge vorhanden sind).

## Offen

- Witt-Projektinhalt (kommt später vom Arbeitslaptop).
