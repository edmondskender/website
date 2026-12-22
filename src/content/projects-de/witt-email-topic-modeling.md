---
title: Topic Modeling von Kunden-E-Mails
org: Witt Gruppe
period: 10/2026 – heute
summary: Gruppierung von Kundenservice-E-Mails nach ihrem Anliegen mit LLM-Zusammenfassungen, Embeddings und BERTopic, um Kundenprobleme und Trends früh zu erkennen.
tags: [BERTopic, Sentence Transformers, UMAP, HDBSCAN, OpenAI API, FastAPI]
filter: nlp
featured: true
order: 3
---

## Kontext

Werkstudent Data Science bei der Witt Gruppe. Der Kundenservice erhält E-Mails zu jeder Art von Thema, von Retouren bis zu nahezu allem anderen. Ziel ist ein Web-Tool, das Kundenprobleme möglichst früh sichtbar macht, damit das Team darauf reagieren und Entwicklungen über die Zeit verfolgen kann.

## Problem

Die E-Mails kommen ohne Labels, ihre Themen sind vermischt und verändern sich mit der Zeit. Manuelles Lesen skaliert nicht, und feste Kategorien übersehen neue Probleme. Die Aufgabe besteht darin, Struktur in den E-Mails zu finden, ohne Kategorien vorab festzulegen.

## Vorgehen

- Bereinigung der E-Mails und Maskierung personenbezogener Daten zum Schutz der Privatsphäre von Kundinnen und Kunden.
- Zusammenfassung jeder E-Mail in wenigen Sätzen mit einem OpenAI-Modell über die Azure-API des Unternehmens, damit die Zusammenfassung das eigentliche Anliegen erfasst.
- Embedding der Zusammenfassungen und Vergleich mehrerer Embedding-Modelle, teils über Azure und teils lokal mit Sentence Transformers.
- Clustering der Embeddings mit BERTopic, UMAP zur Dimensionsreduktion und HDBSCAN zum Clustering.
- Test verschiedener HDBSCAN-Hyperparameter und Bewertung der Cluster-Stabilität über die Hierarchie.

## Ergebnis

- Cluster in drei Granularitätsstufen: grob, mittel und fein. Die feine Stufe zeigt konkrete Probleme.
- Die Ergebnisse werden dem Kundenservice wöchentlich präsentiert; die Rückmeldungen sind sehr positiv.
- Die Pipeline läuft derzeit lokal; die Bereitstellung als Web-Tool ist der nächste Schritt.

## Technologien

Python, pandas, OpenAI API auf Azure (Sprach- und Embedding-Modelle), Sentence Transformers, BERTopic, UMAP, HDBSCAN, FastAPI.
