---
title: Schula – Detecting Crossed-out Words in Handwriting
org: OTH Regensburg, team project
period: '2025'
summary: YOLO-based detection of crossed-out words in handwritten exam answers, placed before OCR in a pipeline that matches answers to a marking scheme.
tags: [YOLO, data annotation, OCR, computer vision, LLMs]
filter: computer vision
featured: true
order: 4
links:
  - label: Repository on GitHub
    href: https://github.com/DominikHommer/Schula
---

## Context

University team project of five students. Schula is a modular framework that analyses handwritten student answers and maps them to the points of a marking scheme, so teachers get a structured starting point for grading. My part was detecting crossed-out words.

## Problem

Handwritten answers contain words and lines that students crossed out. If those reach the text-recognition and LLM stages, OCR gets less accurate and the matching against the marking scheme gets polluted with text the student did not mean to submit.

## Approach

- Took handwritten student texts from a public university dataset and annotated the crossed-out words myself.
- Trained a YOLO detector that finds crossed-out words in scanned handwriting.
- Placed the detector in front of OCR in the computer-vision pipeline, which splits PDFs into lines, cleans them and removes strike-throughs before recognition.
- The cleaned text is passed to an LLM layer that assigns it to the points of the expected solution; results are shown in a Streamlit web app.

## Outcome

Removing strike-throughs before recognition clearly improved OCR accuracy. The module is one step of a pipeline-based framework with clearly separated stages, from PDF to structured text to LLM matching, usable through a local web GUI.

## Stack

My part: Python, YOLO, data annotation. The wider framework adds OCR, LLM APIs with Pydantic and Streamlit.
