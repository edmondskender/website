---
title: Rock, Paper, Scissors – End-to-End ML
org: Personal project
period: 12/2026
summary: Play rock, paper, scissors against the computer by webcam. A hand-gesture detector taken from raw data to a live demo on Google Cloud Run.
tags: [PyTorch, Faster R-CNN, MLflow, ONNX, FastAPI, Docker, CI/CD, Google Cloud Run]
filter: computer vision
metric: 0.933 mAP@0.5
featured: true
order: 1
links:
  - label: Live demo (in German, needs a webcam)
    href: https://gesten-demo-38074801191.europe-west1.run.app
  - label: Code on GitHub
    href: https://github.com/edmondskender/endtoendml
  - label: Model on Hugging Face
    href: https://huggingface.co/edmondskender/gesten-detektor
---

<a class="project__media" href="https://gesten-demo-38074801191.europe-west1.run.app" rel="noopener">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="/projects/rock-paper-scissors.webp" type="image/webp" />
    <img src="/projects/rock-paper-scissors.gif" width="720" height="350" alt="One round of the game: scissors shown to the webcam beat the computer's paper. Opens the live demo." />
  </picture>
</a>

## Context

Personal project that covers the whole life of a model: data, training, release, deployment and a web app that anyone can try. The detector finds hands in a webcam image and recognises six gestures. Three of them drive the game: fist is rock, palm is paper, peace is scissors.

## Problem

A good score in a notebook is not a product yet. The model has to work for people it has never seen, run fast enough on a CPU without a GPU server, and reach the live site only if it passes every check.

## Approach

- **Data:** 10,539 images from a public sample of the HaGRID gesture dataset, split by person, so nobody in the test set appears in training. Training stops if the data no longer matches its recorded fingerprint.
- **Model:** Faster R-CNN in PyTorch with a ResNet-18 backbone I implemented myself. Only the backbone starts from ImageNet weights; the detector learns from the gesture images alone.
- **Tracking and release:** every run is logged in MLflow. A model is only promoted in the registry if it reaches the required mAP and stays under 300 ms per image on a CPU.
- **Serving:** exported to ONNX and served with FastAPI in a Docker image that needs no PyTorch.
- **Web app:** React and TypeScript. The computer picks its move before the countdown starts, and a hand counts only if at least two of three frames agree.
- **CI/CD:** GitHub Actions runs linting and tests, builds the image and sends a test picture through the container. Only then does that same image go live on Google Cloud Run, without a stored password.

## Outcome

- 0.933 mAP@0.5 (0.651 mAP@0.5:0.95) on 1,531 test images of people not seen in training.
- About 97 ms per image on a laptop CPU with two threads, and a median response of about 280 ms from the live demo, including the network.
- Known limits: very small, distant hands are sometimes missed, and since the test images come from the same dataset, results can be worse with other cameras or lighting.
- Webcam images are only used for detection and are not stored. After a quiet period the first request takes a few seconds while the server starts.

## Stack

Python, PyTorch, torchvision, MLflow, ONNX Runtime, FastAPI, React, TypeScript, Tailwind CSS, Docker, GitHub Actions, Google Cloud Run.
