---
title: Topic Modeling of Customer E-Mails
org: Witt Gruppe
period: 10/2026 – present
summary: Grouping customer-service e-mails by their reason with LLM summaries, embeddings and BERTopic, to spot customer problems and trends early.
tags: [BERTopic, Sentence Transformers, UMAP, HDBSCAN, OpenAI API, FastAPI]
filter: nlp
featured: true
order: 4
---

## Context

Working student in data science at Witt Gruppe. Customer service receives e-mails on every kind of topic, from returns to almost anything else. The goal is a web tool that surfaces customer problems as early as possible, so the team can act on them and follow trends over time.

## Problem

The e-mails come without labels, and their topics are mixed and change over time. Reading them by hand does not scale, and fixed categories miss new problems. The task is to find structure in the e-mails without defining the categories up front.

## Approach

- Cleaned the e-mails and masked personal data to protect customer privacy.
- Summarised each e-mail in a few sentences with an OpenAI model through the company's Azure API, so the summary captures why the customer got in touch.
- Embedded the summaries and compared several embedding models, some through Azure and some running locally with Sentence Transformers.
- Clustered the embeddings with BERTopic, using UMAP for dimensionality reduction and HDBSCAN for clustering.
- Tried different HDBSCAN hyperparameters and evaluated how stable the clusters stay across the hierarchy.

## Outcome

- Clusters at three levels of granularity: coarse, medium and fine. The fine level pinpoints specific problems.
- Results are presented to the customer-service team every week, and the feedback has been very positive.
- The pipeline currently runs locally; deployment as a web tool is the next step.

## Stack

Python, pandas, OpenAI API on Azure (language and embedding models), Sentence Transformers, BERTopic, UMAP, HDBSCAN, FastAPI.
