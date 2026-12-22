---
title: Schula – Erkennung durchgestrichener Wörter in Handschrift
org: OTH Regensburg, Teamprojekt
period: '2025'
summary: YOLO-basierte Erkennung durchgestrichener Wörter in handschriftlichen Antworten, vor OCR in einer Pipeline zur Zuordnung zu einem Bewertungsschema.
tags: [YOLO, OpenCV, Datenannotation, OCR, LLMs]
filter: computer vision
featured: true
order: 6
links:
  - label: Repository auf GitHub
    href: https://github.com/DominikHommer/Schula
---

## Kontext

Universitäres Teamprojekt mit fünf Studierenden. Schula ist ein modulares Framework, das handschriftliche Antworten von Studierenden analysiert und den Punkten eines Bewertungsschemas zuordnet. Dadurch erhalten Lehrkräfte eine strukturierte Grundlage für die Bewertung. Mein Teil war die Erkennung durchgestrichener Wörter.

## Problem

Handschriftliche Antworten enthalten Wörter und Zeilen, die Studierende durchgestrichen haben. Gelangen diese in die Texterkennungs- und LLM-Stufen, wird die OCR ungenauer und die Zuordnung zum Bewertungsschema durch Text gestört, den Studierende nicht einreichen wollten.

## Vorgehen

- Verwendung handschriftlicher Texte von Studierenden aus einem öffentlichen Universitätsdatensatz und eigene Annotation der durchgestrichenen Wörter.
- Training eines YOLO-Detektors, der durchgestrichene Wörter in gescannter Handschrift findet.
- Anordnung des Detektors vor der OCR in der Computer-Vision-Pipeline, die PDFs in Zeilen aufteilt, bereinigt und Durchstreichungen vor der Erkennung entfernt.
- Der bereinigte Text wird an eine LLM-Schicht übergeben, die ihn den Punkten der erwarteten Lösung zuordnet; die Ergebnisse erscheinen in einer Streamlit-Web-App.

## Ergebnis

Das Entfernen von Durchstreichungen vor der Erkennung verbesserte die OCR-Genauigkeit deutlich. Das Modul ist ein Schritt eines Pipeline-basierten Frameworks mit klar getrennten Stufen – vom PDF über strukturierten Text bis zur LLM-Zuordnung – und über eine lokale Web-GUI nutzbar.

## Technologien

Mein Teil: Python, YOLO, OpenCV, Datenannotation. Das übergeordnete Framework ergänzt OCR, LLM-APIs mit Pydantic und Streamlit.
