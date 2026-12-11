---
title: Schula – Detecting Crossed-out Words in Handwriting
org: Team project
period: '2025'
summary: YOLO-based detection of crossed-out words in handwritten exam answers, as part of a pipeline that matches student answers to a marking scheme.
tags: [YOLO, OCR, computer vision, LLMs, Streamlit]
filter: computer vision
featured: true
order: 4
links:
  - label: Repository on GitHub
    href: https://github.com/DominikHommer/Schula
---

## Context

Team project. Schula is a modular framework that analyses handwritten student answers and maps them to the points of a marking scheme, so teachers get a structured starting point for grading.

## Problem

Handwritten answers contain words and lines that students crossed out. If those reach the text-recognition and LLM stages, the matching against the marking scheme gets polluted with text the student did not mean to submit.

## Approach

- Trained a YOLO-based detector that finds crossed-out words in scanned handwriting.
- Fed the detections into the computer-vision pipeline, which splits PDFs into lines, cleans them, removes strike-throughs and then runs OCR.
- The cleaned text segments are passed to an LLM layer that assigns them to the points of the expected solution; results are shown in a Streamlit web app.

## Outcome

Strike-through removal is one module of a pipeline-based framework with clearly separated processing steps, from PDF to structured text to LLM matching, usable through a local web GUI.

## Stack

Python, YOLO (Ultralytics), OCR, LLM APIs with Pydantic, Streamlit.
