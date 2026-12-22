---
title: Schere, Stein, Papier – End-to-End-ML
org: Eigenprojekt
period: 12/2026
summary: Schere, Stein, Papier per Webcam gegen den Computer. Ein Handgesten-Detektor von den Rohdaten bis zur Live-Demo auf Google Cloud Run.
tags: [PyTorch, Faster R-CNN, MLflow, ONNX, FastAPI, Docker, CI/CD, Google Cloud Run]
filter: computer vision
metric: 0.933 mAP@0.5
featured: true
order: 1
links:
  - label: Live-Demo (auf Deutsch, Webcam erforderlich)
    href: https://gesten-demo-38074801191.europe-west1.run.app
  - label: Code auf GitHub
    href: https://github.com/edmondskender/endtoendml
  - label: Modell auf Hugging Face
    href: https://huggingface.co/edmondskender/gesten-detektor
---

<a class="project__media" href="https://gesten-demo-38074801191.europe-west1.run.app" rel="noopener">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="/projects/rock-paper-scissors.webp" type="image/webp" />
    <img src="/projects/rock-paper-scissors.gif" width="720" height="350" alt="Eine Spielrunde: Die der Webcam gezeigte Schere schlägt das Papier des Computers. Öffnet die Live-Demo." />
  </picture>
</a>

## Kontext

Eigenprojekt, das den gesamten Lebenszyklus eines Modells abdeckt: Daten, Training, Veröffentlichung, Deployment und eine Web-App, die jeder ausprobieren kann. Der Detektor findet Hände im Webcam-Bild und erkennt sechs Gesten. Drei davon steuern das Spiel: Faust ist Stein, offene Hand ist Papier und Peace-Zeichen ist Schere.

## Problem

Ein guter Wert in einem Notebook ist noch kein Produkt. Das Modell muss bei Personen funktionieren, die es zuvor nicht gesehen hat, auf einer CPU ohne GPU-Server ausreichend schnell laufen und nur dann auf der Live-Seite erscheinen, wenn es alle Prüfungen besteht.

## Vorgehen

- **Daten:** 10.539 Bilder aus einer öffentlichen Stichprobe des HaGRID-Gestendatensatzes, aufgeteilt nach Personen, sodass niemand aus dem Testdatensatz im Training vorkommt. Das Training stoppt, wenn die Daten nicht mehr zu ihrem gespeicherten Fingerabdruck passen.
- **Modell:** Faster R-CNN in PyTorch mit einem selbst implementierten ResNet-18-Backbone. Nur das Backbone startet mit ImageNet-Gewichten; der Detektor lernt ausschließlich aus den Gestenbildern.
- **Tracking und Veröffentlichung:** Jeder Lauf wird in MLflow protokolliert. Ein Modell wird in der Registry nur dann weitergegeben, wenn es die geforderte mAP erreicht und auf einer CPU unter 300 ms pro Bild bleibt.
- **Bereitstellung:** Export nach ONNX und Bereitstellung mit FastAPI in einem Docker-Image, das PyTorch nicht benötigt.
- **Web-App:** React und TypeScript. Der Computer wählt seinen Zug vor dem Countdown, und eine Hand zählt nur, wenn mindestens zwei von drei Bildern übereinstimmen.
- **CI/CD:** GitHub Actions führt Linting und Tests aus, baut das Image und schickt ein Testbild durch den Container. Erst danach geht genau dieses Image ohne gespeichertes Passwort auf Google Cloud Run live.

## Ergebnis

- 0,933 mAP@0.5 (0,651 mAP@0.5:0.95) auf 1.531 Testbildern von Personen, die nicht im Training vorkamen.
- Etwa 97 ms pro Bild auf einer Laptop-CPU mit zwei Threads und eine mediane Antwortzeit von etwa 280 ms bei der Live-Demo, einschließlich Netzwerk.
- Bekannte Grenzen: Sehr kleine, weit entfernte Hände werden gelegentlich nicht erkannt. Da die Testbilder aus demselben Datensatz stammen, können die Ergebnisse bei anderen Kameras oder Lichtverhältnissen schlechter ausfallen.
- Webcam-Bilder werden nur für die Erkennung verwendet und nicht gespeichert. Nach einer Ruhephase dauert die erste Anfrage einige Sekunden, während der Server startet.

## Technologien

Python, PyTorch, torchvision, MLflow, ONNX Runtime, FastAPI, React, TypeScript, Tailwind CSS, Docker, GitHub Actions, Google Cloud Run.
