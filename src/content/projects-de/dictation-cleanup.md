---
title: Diktat-Bereinigung – ein lokal feinabgestimmtes LLM
org: Eigenprojekt
period: 12/2026
summary: Ein mit LoRA feinabgestimmtes 2B-Sprachmodell bereinigt deutsche Diktate in 132 ms auf meinem Laptop, ohne sie umzuformulieren oder zu beantworten.
tags: [LoRA, QLoRA, Qwen3.5, Hugging Face TRL, PEFT, llama.cpp, MLflow, Wissensdestillation]
filter: nlp
metric: 5,3 % WER · 132 ms
featured: true
order: 2
links:
  - label: Code und Ergebnisse auf GitHub
    href: https://github.com/edmondskender/diktat-aufraeumer
---

<a class="project__media" href="https://github.com/edmondskender/diktat-aufraeumer" rel="noopener">
  <img src="/projects/dictation-cleanup.svg" width="1080" height="224" alt="Ein erfundenes deutsches Diktat vor und nach der Bereinigung: Ein Füllwort und eine Selbstkorrektur werden entfernt, eine Zahl, ein falsch verstandener Fachbegriff und die Zeichensetzung werden korrigiert, alle anderen Wörter bleiben gleich. Öffnet den Code auf GitHub." />
</a>

## Kontext

Eigenprojekt. Ich diktiere häufig auf Deutsch mit der App Hex, deren Spracherkennung (Parakeet) auf meinem Laptop läuft. Der Rohtext enthält jedes „ähm“, jeden Versprecher und jeden falsch verstandenen Fachbegriff. Ein kleines Sprachmodell bereinigt nun jedes Diktat lokal vor dem Einfügen, sodass kein Text den Laptop verlässt.

## Problem

Die Bereinigung muss streng sein: Füllwörter und Wiederholungen entfernen, Selbstkorrekturen auflösen sowie Zeichensetzung, Zahlen und Fachbegriffe korrigieren – aber niemals umformulieren, kürzen oder die Reihenfolge ändern. Ist das Diktat eine Frage oder Anweisung, muss das Modell es bereinigen statt zu beantworten. All das muss in etwa 0,3 s fertig sein, damit sich das Diktieren nicht langsam anfühlt.

## Vorgehen

- **Daten:** Ein Teacher-Modell (Claude) erstellte nach einem schriftlichen Styleguide aus eigenen und synthetischen Diktaten im gleichen Stil 3.197 Paare aus Roh- und bereinigtem Text. 150 reale Diktate wurden vor jedem Training als Testdatensatz eingefroren und niemals dafür verwendet.
- **Modell:** Qwen3.5-2B, mit LoRA und Hugging Face TRL beziehungsweise PEFT feinabgestimmt, wobei nur 1,6 % der Gewichte trainiert wurden. Die Läufe wurden in MLflow auf einem GPU-Server der Universität protokolliert.
- **LoRA im Vergleich zu QLoRA:** Beide wurden auf denselben Daten trainiert. QLoRA benötigte 2,7 statt 5,1 GB GPU-Speicher, dauerte jedoch 14,5 statt 4,5 Minuten und war etwas weniger genau. Bei einem so kleinen Modell gewann daher normales LoRA.
- **Bereitstellung:** Der Adapter wurde in das Basismodell zusammengeführt und als 2-GB-GGUF-Datei für llama.cpp exportiert, das als Hintergrunddienst auf der Laptop-GPU (RTX 3080 Ti) läuft. Eine Hex-Transformation sendet jedes Diktat dorthin und fügt den Rohtext ein, falls innerhalb von 1 s keine Antwort kommt.
- **Geschwindigkeit:** Da die Ausgabe fast eine Kopie der Eingabe ist, schlägt Lookup Decoding die nächsten Wörter direkt aus dem Rohtext vor und das Modell prüft mehrere gleichzeitig. Die Ausgabe bleibt gleich, die benötigte Zeit halbiert sich.
- **Baselines:** Dieselben 2B-, 4B- und 9B-Modelle ohne Training sowie ein kleiner selbst trainierter Encoder, der nur entscheidet, welche Wörter erhalten bleiben.

## Ergebnis

- Auf 150 realen, im Training nicht gesehenen Diktaten: 5,3 % Wortfehlerrate (Rohtext 6,8 %, untrainiertes 9B 12,2 %), 93 % korrekte Zeichensetzung und 89 % korrekte Fachbegriffe – vor allen untrainierten Modellen.
- Ohne Training beantwortete das 2B jedes zweite Diktat, statt es zu bereinigen. Nach 4,5 Minuten Training geschieht das nur noch bei 0,7 %.
- 132 ms für ein typisches Diktat; 143 von 150 Diktaten sind innerhalb von 430 ms fertig. Der gemessene Overhead außerhalb des Modells (Skript, HTTP, JSON) beträgt nur 2–10 ms.
- Der Encoder für Behalten oder Löschen kam überraschend nah heran (5,2 % WER in 30 ms auf einer CPU), kann aber keine Zahlen oder falsch verstandenen Begriffe korrigieren.
- Bekannte Grenzen: Die Referenzantworten für den Testdatensatz sind Entwürfe eines anderen Modells (Gemini), die nicht manuell geprüft wurden. Diktate und Audio werden niemals veröffentlicht; das Beispiel oben ist erfunden.

## Technologien

Python, PyTorch, Hugging Face TRL, PEFT, bitsandbytes, MLflow, llama.cpp (GGUF, CUDA), Claude- und Gemini-APIs, Hex.
