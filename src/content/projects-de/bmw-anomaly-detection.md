---
title: Anomalieerkennung für Fördersysteme
org: BMW Group, Werk Regensburg
period: 08/2024 – 03/2025
summary: Adaptive, gerätespezifische Schwellenwerte und Alarme auf Live-Sensordaten vernetzter Förderanlagen, um Störungen früh zu erkennen und Stillstände zu vermeiden.
tags: [Splunk SPL, Anomalieerkennung, Dashboards, Alarmierung]
filter: time series
metric: 8 Monate
featured: true
order: 4
---

## Kontext

Achtmonatiges Praktikum im Predictive-Maintenance-Team (Steuerung, Verbindungstechnik und Digitalisierung der Instandhaltung) am Regensburger Werk der BMW Group.

## Problem

Fördersysteme liefern laufend Betriebsdaten wie Wirkstrom und Barcode-Qualität. Statische Grenzwerte passen nicht zu jedem Gerät, wodurch entstehende Störungen entweder übersehen oder in Fehlalarmen versteckt wurden. Ziel war es, Anomalien früh genug zu erkennen, um ungeplante Stillstände zu vermeiden.

## Vorgehen

- Analyse und Visualisierung der Wirkstrom- und Barcode-Qualitätsdaten verschiedener Anlagen, um Trends und mögliche Anomalien zu erkennen.
- Ablösung statischer Grenzwerte durch einen gleitenden Trend pro Gerät sowie manuelle Feinjustierung über Delta-Werte aus Lookup-Tabellen, damit sich die Schwellenwerte an jeden Anwendungsfall anpassen.
- Entwicklung von Skripten zur Datenverarbeitung in Splunks Search Processing Language (SPL), um gerätespezifische Schwellenwerte direkt auf den Produktivdaten zu berechnen.
- Aufbau interaktiver Dashboards zur Prüfung möglicher Alarme und Mitarbeit am Anomalie-Score-Alarming des Teams.

## Ergebnis

Ein Monitoring-Setup mit Dashboards und automatisierten Alarmen, das Abweichungen früh sichtbar macht und schnelle, datenbasierte Entscheidungen in der Instandhaltung unterstützt. Technische Dokumentation und Roadmaps wurden an das Team übergeben.

## Technologien

Splunk (SPL), statistische Analyse, Datenvisualisierung.
