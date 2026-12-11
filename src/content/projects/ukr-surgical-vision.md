---
title: Real-time Computer Vision for Laparoscopic Surgery
org: University Hospital Regensburg
period: 03/2024 – 12/2024
summary: A feasibility study on detecting and outlining anatomical structures in laparoscopic video in real time with YOLO and GPU acceleration.
tags: [YOLO, PyTorch, OpenCV, CUDA, data augmentation]
filter: computer vision
metric: real-time
featured: true
order: 2
---

## Context

Student assistant in the Department of Surgery at University Hospital Regensburg, early in my studies. The clinicians provided the medical question; my task was to find out whether the AI side is technically feasible.

## Problem

During laparoscopic operations, critical anatomical structures can be hard to distinguish on the video feed. A system that marks them in live video needs both reliable detection and very low latency. The open question was whether that is possible at all.

## Approach

- Researched computer vision, deep learning and CNNs, and learned to work with YOLO.
- Trained YOLO models on existing, already annotated datasets.
- Ran live detection on surgical videos to outline relevant structures and checked the results.
- Used GPU acceleration with CUDA so detection runs smoothly in real time.
- Looked into data augmentation, such as rotating and mirroring images, to get more out of the small datasets that are typical in medicine.

## Outcome

A research prototype showing that live detection on laparoscopic video can run in real time. Progress was presented to the surgical team regularly. The project did not go beyond this stage, but it was my introduction to computer vision and deep learning.

## Stack

Python, YOLO, PyTorch, OpenCV, CUDA.
