# Deutsche Website mit direktem EN/DE-Wechsler — Design

## Absicht und Warum

Die Portfolio-Website ist bisher ausschließlich auf Englisch verfügbar. Besucher sollen die komplette Website künftig auch auf Deutsch lesen und mit einem sichtbaren, direkten Wechsel zwischen den Sprachen navigieren können. Die bestehende englische Version und ihre öffentlichen URLs bleiben unverändert.

## Entscheidungen aus der Abstimmung

- **Gewählte Bedienung: Variante A.** `EN / DE` steht direkt rechts in der bestehenden Navigation. Die aktive Sprache ist teal und als aktueller Seitenbereich gekennzeichnet; die andere Sprache ist ein Link. Kein Aufklappmenü, keine Flaggen und kein JavaScript für den Wechsel erforderlich.
- **Umfang: komplette Website.** Navigation, Startseite, Skills und deren interaktive Beschriftungen, Erfahrung, Zitate, Kontakt, Projektlisten, alle Projektdetailseiten, Filtermeldungen, 404-Seiten sowie SEO-Metadaten werden übersetzt.
- **URL-Modell:** Englisch bleibt unter `/` und `/work/<slug>/`; Deutsch liegt unter `/de/` und `/de/work/<slug>/`. Projekt-Slugs bleiben sprachübergreifend gleich, damit der Wechsler immer auf demselben Projekt bleibt.
- **Keine automatische Sprachweiterleitung.** Die Browsersprache verändert weder URL noch Inhalt; Besucher wählen selbst.
- **CV:** Der vorhandene englische PDF-Download bleibt vorerst unverändert. Die deutsche Seite kennzeichnet ihn als englisches PDF. Die private deutsche CV-Datei unter `referenzen/` wird weder veröffentlicht noch verschoben.

## Ziele

- Natürliches, fachlich präzises Deutsch statt wörtlicher maschineller Übersetzung; etablierte technische Fachbegriffe und Eigennamen bleiben erhalten.
- Beide Sprachfassungen bieten dieselben Inhalte, Bedienelemente und Projektseiten.
- Der Sprachwechsel bleibt auf derselben Seite beziehungsweise auf demselben Projekt und funktioniert auch ohne JavaScript.
- Alle internen Links führen innerhalb der gewählten Sprache; die bestehenden Anker-IDs bleiben unverändert.
- Korrekte `lang`-, Canonical-, `hreflang`- und Open-Graph-Angaben sowie deutsche URLs in der Sitemap.
- Responsive Darstellung ohne horizontales Überlaufen, sichtbare Tastaturfokusse und ausreichend große Touch-Ziele.

## Nicht-Ziele

- Kein neues visuelles Design abseits des Sprachwechslers und notwendiger mobiler Platzanpassungen.
- Keine automatische Übersetzung im Browser und kein externer Übersetzungsdienst.
- Keine zusätzlichen Sprachen, keine Sprach-Cookies und keine serverseitige Rendering-Infrastruktur.
- Keine Migration englischer URLs zu `/en/`.
- Kein öffentlicher deutscher Lebenslauf und keine Verwendung privater Referenzdateien.

## Anti-Ziele

Die Änderung wäre auch bei technisch funktionierendem Routing ein Fehlschlag, wenn:

- deutsche Seiten noch nennenswerte englische UI- oder Fließtexte enthalten (abgesehen von Fachbegriffen, Eigennamen und dem gekennzeichneten CV),
- bestehende englische Links oder Lesezeichen brechen,
- der Wechsel auf einer Projektdetailseite stattdessen zur Startseite führt,
- deutsche Inhalte nur nach einem Klick clientseitig entstehen oder ohne JavaScript fehlen,
- englische und deutsche Projektinhalte auseinanderlaufen können, ohne dass ein Test dies erkennt,
- die deutsche Navigation auf schmalen Bildschirmen überläuft oder Bedienelemente versteckt.

## Ansätze

### 1. Astro-i18n mit gemeinsamen Seitenansichten und getrennten Inhaltsdateien (gewählt)

Astros integriertes i18n-Routing mit `en` als Standardsprache und `de` als zweiter Sprache; `prefixDefaultLocale: false`. Englische und deutsche Routen sind dünne Einstiegspunkte, die gemeinsame Home-, Projekt- und 404-Ansichten mit einer `locale` rendern. Wiederholbare UI-Texte liegen in einem typisierten Nachrichtenmodul. Projekte erhalten eine zweite, strukturgleiche Content Collection mit einer deutschen Markdown-Datei pro englischer Datei.

**Vorteile:** statische Seiten, gute SEO, keine doppelte Komponentenlogik, klare redaktionelle Trennung der Übersetzungen und bestehende englische URLs bleiben stabil.

**Kosten:** zusätzliche deutsche Markdown-Dateien und einmalige Umstellung der Komponenten auf Locale und lokalisierte URLs.

### 2. Sprachwechsel nur clientseitig auf derselben URL

Ein JavaScript-Wörterbuch ersetzt die Texte auf der aktuellen Seite.

**Verworfen:** Projektdetails und Metadaten sind nicht sauber statisch pro Sprache adressierbar, ohne JavaScript fehlt die Übersetzung, und Suchmaschinen sowie geteilte Links erhalten keine eigenständige deutsche Fassung.

### 3. Vollständig getrennte Komponenten und Seitenbäume

Ein unabhängiger deutscher Komponenten- und Seitenbaum neben dem englischen.

**Verworfen:** Layout, Interaktionen und Fehlerbehebungen müssten doppelt gepflegt werden; die beiden Versionen würden zwangsläufig auseinanderlaufen.

Ebenfalls verworfen ist ein symmetrisches `/en/`- und `/de/`-Modell: Es wäre sauber, würde aber alle bestehenden englischen URLs und deren SEO-Signale unnötig verändern.

## Aufbau und Verhalten

### Routing und gemeinsame Ansichten

- In `astro.config.mjs` werden `locales: ['en', 'de']`, `defaultLocale: 'en'` und `routing.prefixDefaultLocale: false` konfiguriert.
- `src/pages/index.astro` und ein neuer deutscher Einstieg `src/pages/de/index.astro` rendern dieselbe Home-Ansicht mit unterschiedlicher Locale.
- `src/pages/work/[slug].astro` und `src/pages/de/work/[slug].astro` rendern dieselbe Projektansicht. Deutsche statische Pfade entstehen aus den deutschen Projekteinträgen; dieselben Dateinamen ergeben dieselben Slugs.
- `src/pages/404.astro` und `src/pages/de/404.astro` verwenden dieselbe 404-Ansicht. Beide sind `noindex` und ohne Canonical/hreflang.
- `netlify.toml` erhält die dokumentierte Regel `/de/* → /de/404.html` mit Status 404. Dank Netlify-Shadowing gelten sie nur für nicht vorhandene deutsche Dateien; vorhandene Seiten und Assets bleiben erreichbar. Die bestehende englische Root-404 bleibt das Standardverhalten für andere unbekannte Pfade.
- Es gibt kein Astro-Fallback auf Englisch: Die gewünschte vollständige Parität wird stattdessen beim Build und durch Tests abgesichert.

### Zentrale Sprach- und URL-Helfer

Ein kleines Modul unter `src/i18n/` stellt bereit:

- den Typ `Locale = 'en' | 'de'` und vollständige, typisierte UI-Nachrichten für beide Sprachen,
- lokale Pfade für Home, Abschnitte und Projekte,
- den Gegenlink für den Sprachwechsel anhand des aktuell gerenderten Pfades,
- lokalisierte Anzeigenamen für die unveränderten internen Projektfilter-IDs.

Filter-IDs wie `computer vision` bleiben interne stabile Schlüssel. Sichtbare Chips, Punktewolkenbeschriftungen und Statusmeldungen verwenden die jeweilige Übersetzung. Die ID wird dadurch nicht mit der Anzeige verwechselt.

### Sprachwechsler und Navigation

- Die vorhandene `Nav.astro` erhält die Locale und rendert ihre eigenen Home-/Abschnittslinks sprachrichtig.
- Rechts nach den drei bestehenden Navigationslinks erscheint `EN / DE` in der ruhigen Mono-Schrift aus dem Prototyp. Die aktive Sprache ist teal; die andere ist ein normaler Link mit `hreflang` und passendem accessible Namen.
- Die aktive Sprache wird als `<span aria-current="page">` ausgezeichnet, die andere als `<a>`. Der Schrägstrich ist dekorativ. Eine lokalisierte Gruppenbezeichnung erklärt die Sprachwahl.
- Der Wechsel verlinkt bei Projekten auf denselben Slug in der anderen Sprache. Auf der Startseite wechselt er zwischen `/` und `/de/`.
- Alle Sprachlinks sind echte URLs und funktionieren mit Tastatur, neuem Tab, deaktiviertem JavaScript und Reload.
- Die drei normalen Navigationslinks und beide Sprachen bleiben auch mobil sichtbar. Ab etwa 360 px darf der Header bei Bedarf auf eine kompakte zweizeilige Anordnung wechseln, statt Text oder Touch-Ziele zu verkleinern beziehungsweise abzuschneiden.

### UI, Daten und interaktive Texte

- Die gemeinsame Basis erhält `locale` und übersetzt unter anderem den Skip-Link, Seitentitel, Description und Bild-Alt-Metadaten.
- `site.ts` behält vorhandene englische Felder für Kompatibilität mit CV-Build und Tests; deutsche Gegenstücke werden ergänzt statt die bisherige Datenstruktur unnötig umzubauen.
- Bereits vorhandene deutsche Angaben in `experience.ts` und `skills.ts` werden wiederverwendet. Fehlende deutsche Website-Kurztexte werden ergänzt; CV-spezifische englische Felder und der CV-Generator bleiben unverändert.
- Zitate erhalten deutsche Gegenstücke für Text, Quelle und Rollenbezeichnung. Es handelt sich um getreue deutsche Wiedergaben der bereits englisch wiedergegebenen Arbeitszeugnisaussagen, nicht um einen behaupteten wörtlichen Originaltext.
- Sprachlevel und kurze Skills-/Projektlabels werden für die Website lokalisiert; vorhandene kurze CV-Bezeichnungen werden nur dann verwendet, wenn sie auch auf der Website gut lesbar sind.
- Kontakt und Projektabschluss werden übersetzt. Der deutsche CV-Link lautet sinngemäß `CV (PDF, Englisch)` und zeigt weiterhin auf `/cv-edmond-skender.pdf`.
- `filter.ts`, `pipeline.ts` und `cloud.ts` beziehen sichtbare Texte aus demselben client-tauglichen Nachrichtenmodul beziehungsweise aus bereits lokaliserten `data-*`-Attributen. Die Locale wird aus dem serverseitig gesetzten `<html lang>` gelesen.
- Die Punktewolke erhält pro Thema sowohl die stabile Filter-ID als auch das lokalisierte Label und eine lokalisierte Projektanzahl. Klick- und Filterlogik verwenden weiterhin ausschließlich die stabile ID.
- Bestehende Abschnitts-IDs (`work`, `experience`, `contact`) und die Scroll-/Fokuslogik bleiben unverändert; nur Linkpräfixe und sichtbare Texte werden lokalisiert.

### Projektinhalte

- Die vorhandene englische Collection bleibt `projects` unter `src/content/projects/`.
- Eine zweite Collection `projectsDe` unter `src/content/projects-de/` verwendet exakt dasselbe validierte Frontmatter-Schema. Gemeinsame Schema- und Datentypen werden wiederverwendet.
- Jede englische Datei einschließlich nicht vorgestellter Projekte und Entwürfe erhält eine deutsche Datei mit demselben Dateinamen. Entwürfe bleiben in beiden Sprachen unveröffentlicht.
- Titel, Organisation, Zeitraum, Summary, Tags, Metrik, Linklabels und Markdown-Body werden sinnvoll lokalisiert. `filter`, `featured`, `order`, `draft`, Links und Slug bleiben semantisch identisch.
- Projektlisten und Detailseiten laden ausschließlich die Collection ihrer Locale. Die deutsche Version enthält dadurch auch „Weitere Projekte“ und alle acht vorhandenen Projektdetailseiten.
- Ein Test vergleicht englische und deutsche Datei-IDs sowie Veröffentlichungs-, Sortier- und Filterstruktur, damit fehlende oder versehentlich abweichende Übersetzungen auffallen.

### SEO und Metadaten

- Jede indexierbare Seite setzt ihr eigenes sprachrichtiges `<html lang>`, einen selbstreferenziellen Canonical sowie alternative Links für `en`, `de` und `x-default` (Englisch).
- Open Graph erhält die lokalisierte Title-/Description-Version und die passende Locale; das vorhandene absolute OG-Bild bleibt zunächst gleich.
- Die Sitemap enthält alle englischen und deutschen indexierbaren URLs. Die vorhandene Sitemap-Integration wird, soweit vorgesehen, mit den beiden Sprachen für Alternativangaben konfiguriert.
- 404-Seiten bleiben aus Index, Canonical und Sitemap ausgenommen.

## Übersetzungsstil

- Professionell, knapp und natürlich; keine unnötige Anrede und keine werblichen Übertreibungen.
- Übliche Begriffe wie Machine Learning, Data Science, Computer Vision, NLP, MLOps, OCR, LLM und Produktnamen bleiben bestehen, sofern sie im deutschen Fachkontext üblich sind.
- Überschriften wie „Kontext“, „Problem“, „Vorgehen“, „Ergebnis“ und „Technologien“ werden konsistent verwendet.
- Zahlen, Noten und Zeitangaben werden im Deutschen korrekt wiedergegeben, ohne ihren fachlichen Inhalt zu ändern.

## Prüfung

- **Unit-Tests:** Locale-/URL-Helfer und Roundtrip des Sprachwechsels, vollständige UI-Nachrichten, Projektparität und stabile Filterlogik.
- **Build-/Dist-Tests:** erwartete deutsche Home- und Projektdateien, deutsche Sitemap-Einträge, keine defekten internen Links, korrekte Canonicals/hreflang/html-lang/noindex und die deutsche Netlify-404-Regel.
- **E2E-Tests:** EN → DE → EN auf der Startseite, seitenidentischer Wechsel auf Projektdetails, direkte deutsche Deep Links und Reloads, lokalisierte Navigation/Filter/Skills-Hilfen und deutscher 404 mit echtem Status 404.
- **Bestandstests:** Alle bisherigen englischen Seiten-, Animations-, Filter-, CV- und Datenschutzprüfungen bleiben bestehen und müssen weiterlaufen.
- **Responsive und Bedienung:** Desktop sowie 390 px und 320 px ohne horizontalen Seitenüberlauf; Sprachwechsel und Navigation per Tastatur, sichtbarer Fokus, keine doppelte oder fehlende Ansage der aktiven Sprache.
- **Abschließende Befehle:** `npm test`, `npm run test:dist`, `npm run test:e2e`, `npm run test:cv` sowie `npx astro check`.

## Dem Umsetzenden überlassen

- Konkrete Namen und Dateiorte der gemeinsamen Home-/Projekt-/404-Ansichten und der i18n-Hilfsmodule, passend zur bestehenden Projektstruktur.
- TypeScript-Details zum gemeinsamen Laden zweier Astro Content Collections ohne ungeprüfte Typabstriche.
- Die endgültige Formulierung einzelner Übersetzungen innerhalb des beschriebenen Stils.
- Die genaue CSS-Schwelle und zweizeilige Anordnung für besonders schmale Displays.
- Ob clientseitige Skripte Nachrichten direkt importieren oder serverseitig vorbereitete Datenattribute verwenden; entscheidend ist eine gemeinsame Übersetzungsquelle ohne doppelte Textpflege.
- Aufteilung und konkrete Namen zusätzlicher Tests sowie kleinere Anpassungen bestehender Tests an absichtlich neue deutsche Routen und Texte.
