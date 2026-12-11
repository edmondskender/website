---
title: Real-time Computer Vision for Laparoscopic Surgery
org: University Hospital Regensburg
period: 03/2024 – 12/2024
summary: A YOLO-based system that detects and highlights anatomical structures in laparoscopic video in real time to support surgeons.
tags: [YOLO, PyTorch, OpenCV, CUDA, data annotation]
filter: computer vision
metric: real-time
featured: true
order: 2
---

## Context

Student assistant in the Department of Surgery at University Hospital Regensburg. The clinicians provided the medical input; I built the AI side.

## Problem

During laparoscopic operations, critical anatomical structures can be hard to distinguish on the video feed. The aim was a system that recognises and visibly marks relevant structures in live video, which requires both high precision and very low latency.

## Approach

- Implemented and adapted a YOLO object-detection model in Python to detect and colour-highlight relevant anatomical features in real time.
- Trained and fine-tuned the model to improve detection accuracy and throughput.
- Used GPU acceleration (CUDA) and OpenCV for fast, lag-free video processing.
- Planned and ran validation tests of the system's performance and reliability.
- Started building and annotating a specialised medical dataset by selecting suitable frames from surgical videos.

## Outcome

A working real-time detection and visualisation pipeline for laparoscopic video. Progress was documented and presented to the surgical team regularly; the department described the collaboration as being on equal footing.

## Stack

Python, YOLO, PyTorch, OpenCV, CUDA.
