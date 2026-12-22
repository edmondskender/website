---
title: Echtzeit-Computer-Vision für laparoskopische Operationen
org: Universitätsklinikum Regensburg
period: 03/2024 – 12/2024
summary: 'Machbarkeitsstudie für laparoskopische Operationen: Echtzeit-YOLO-Erkennung, die anatomische Strukturen im Video mithilfe von GPU-Beschleunigung markiert.'
tags: [YOLO, OpenCV, CUDA, Datenaugmentation]
filter: computer vision
metric: Echtzeit
featured: true
order: 5
---

## Kontext

Studentische Hilfskraft in der Chirurgischen Klinik des Universitätsklinikums Regensburg zu einem frühen Zeitpunkt meines Studiums. Das medizinische Team stellte die klinische Fragestellung; meine Aufgabe war zu prüfen, ob die KI-Seite technisch machbar ist.

## Problem

Bei laparoskopischen Operationen sind kritische anatomische Strukturen im Videobild teilweise schwer zu unterscheiden. Ein System, das sie im Live-Video markiert, benötigt sowohl zuverlässige Erkennung als auch sehr geringe Latenz. Offen war, ob das grundsätzlich möglich ist.

## Vorgehen

- Recherche zu Computer Vision, Deep Learning und CNNs sowie Einarbeitung in YOLO.
- Training von YOLO-Modellen auf vorhandenen, bereits annotierten Datensätzen.
- Live-Erkennung auf Videos, um Strukturen zu markieren, und Prüfung der Ergebnisse.
- GPU-Beschleunigung mit CUDA, damit die Erkennung flüssig in Echtzeit läuft.
- Untersuchung von Datenaugmentation, etwa Drehen und Spiegeln von Bildern, um die in der Medizin typischen kleinen Datensätze besser zu nutzen.

## Ergebnis

Ein Forschungsprototyp zeigte, dass die Live-Erkennung auf Videos in Echtzeit laufen kann. Die Fortschritte wurden dem Operationsteam regelmäßig vorgestellt. Das Projekt ging nicht über diesen Stand hinaus, war aber mein Einstieg in Computer Vision und Deep Learning.

## Technologien

Python, YOLO, OpenCV, CUDA.
