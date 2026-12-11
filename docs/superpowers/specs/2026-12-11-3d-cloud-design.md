# 3D-Punktewolke im Hero — Design (kurz)

## Absicht

Die Punktewolke im Hero soll sofort als dreidimensional erkennbar sein und sich
per Ziehen in alle Richtungen drehen lassen. Sie zeigt spielerisch, dass hier
jemand mit Daten und Modellen arbeitet, und lädt zum Anfassen ein.

## Ziele

- Die Wolke wirkt von Anfang an räumlich: Sie dreht sich im Ruhezustand langsam
  von selbst, und die Tiefe ist sichtbar (hinten kleiner und blasser, vorne
  größer und heller).
- Ziehen mit Maus/Finger dreht die Wolke um zwei Achsen (links/rechts und
  hoch/runter). Nach dem Loslassen schwingt sie sanft nach und geht danach
  wieder in die langsame Eigendrehung über.
- Alles Bestehende bleibt erhalten: das Zusammenfliegen beim Laden, die
  Hervorhebung beim Überfahren, der Klick zum Filtern, die Cluster-Kreuze und
  die Beschriftung, die jetzt mit dem Cluster mitwandert.

## Nicht-Ziele

- Kein WebGL, kein three.js, kein neues Paket (auch nicht Motion: es bietet für
  3D-Wolken nichts Fertiges; das Nachschwingen sind wenige Zeilen).
- Keine Zoom-Funktion (Mausrad scrollt weiter die Seite).
- Kein Umbau der übrigen Seite.

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)

- Ein Klick, der eigentlich filtern sollte, dreht stattdessen, oder umgekehrt.
- Auf Touch-Geräten lässt sich die Seite über der Wolke nicht mehr scrollen.
- Ruckeln oder spürbar langsamere Seite.
- Die Wolke kippt in eine Lage, in der die Cluster übereinanderliegen und
  unlesbar werden.

## Ansätze

1. **Eigene 3D-Mathematik im bestehenden Canvas (gewählt).** Punkte bekommen
   eine Tiefe z, werden pro Frame gedreht und perspektivisch projiziert.
   Klein, schnell, baut auf dem Vorhandenen auf.
2. three.js/WebGL: mehr Effekte möglich, aber ~150 KB extra und Hover, Filter
   und Beschriftungen müssten neu gebaut werden. Für ~210 Punkte überdimensioniert.
3. DOM-Punkte mit CSS-3D und Motion: 200 transformierte Elemente ruckeln, der
   Filter-Klick wird schwierig. Verworfen.

## Wie es gebaut wird

- **Daten (`src/lib/cloud.ts`):** `generateClusters` bekommt eine z-Koordinate
  dazu. Clusterzentren liegen nicht mehr auf einem flachen Ring, sondern
  verteilt im Raum (z. B. auf einer Kugel), damit sie sich aus jedem Blickwinkel
  möglichst wenig verdecken; jede Wolke ist ein 3D-Gauß-Blob. Deterministisch
  per Seed wie bisher. Die Startpositionen (Rauschen) werden ebenfalls 3D.
- **Reine Hilfsfunktionen (`src/lib/cloud.ts`, mit Unit-Tests):** Drehen um
  zwei Winkel, perspektivische Projektion (liefert x, y und Tiefe), Unterscheidung
  Klick vs. Ziehen (Schwellwert in Pixeln), Nachschwingen (Geschwindigkeit, die
  pro Sekunde abklingt, frameraten-unabhängig wie `easeFactor`).
- **Zeichnen (`src/scripts/cloud.ts`):** Punkte nach Tiefe sortiert zeichnen
  (hinten zuerst); Größe und Deckkraft hängen von der Tiefe ab. Hover-Treffer,
  Ausweichen vor dem Cursor, Kreuze und Beschriftungen arbeiten mit den
  projizierten 2D-Positionen.
- **Bedienung:** Pointer-Events mit Pointer-Capture. Unter ~5 px Bewegung zählt
  es als Klick (filtert wie bisher), darüber als Ziehen (dreht). Cursor `grab` /
  `grabbing`, über einem Cluster weiterhin `pointer`. Der Kippwinkel nach oben/
  unten wird begrenzt (etwa ±60°), damit die Wolke nicht unlesbar kippt.
- **Touch:** `touch-action: pan-y` auf dem Canvas: waagerechtes Wischen dreht,
  senkrechtes scrollt die Seite. (Unter 480 px ist die Wolke ohnehin
  ausgeblendet; betrifft also Tablets und große Phones.)
- **Reduzierte Bewegung:** keine Eigendrehung, kein Nachschwingen, kein
  Zusammenfliegen; Drehen per Hand bleibt möglich und zeichnet direkt neu.
- **Ohne JavaScript:** das statische SVG bleibt als flaches Ersatzbild.

## Dem Umsetzenden überlassen

Konkrete Zahlen (Drehgeschwindigkeit, Perspektivstärke, Abklingrate,
Größen-/Deckkraftbereich), solange es ruhig und hochwertig wirkt und zur
bestehenden Optik passt. Anpassung der bestehenden Unit- und E2E-Tests.
