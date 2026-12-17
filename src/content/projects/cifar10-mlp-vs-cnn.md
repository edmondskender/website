---
title: CIFAR-10 – MLP vs. CNN
org: M.Sc. course Modern Machine Learning
period: '2026'
summary: 'An ablation study on CIFAR-10 in JAX and Flax, from an MLP baseline at 51% to a compact, regularised CNN at 82.6% test accuracy.'
tags: [JAX, Flax, Optax, scikit-learn, CNN, ablation study]
filter: computer vision
metric: 82.6% test
featured: true
order: 8
---

## Context

Mini project in the M.Sc. course Modern Machine Learning at the University of Regensburg: image recognition on CIFAR-10, 60,000 small natural images in ten classes. Individual project.

## Problem

How far can a simple model get on CIFAR-10 when trained from scratch, and which design choice is responsible for how much of the gain? Each step should be measured on its own, with a fair split between validation and test data.

## Approach

- Split the 50,000 training images into 45,000 for training and 5,000 for validation (stratified), and kept the 10,000 test images untouched until the final model.
- Standardised pixels per channel with statistics from the training split only.
- Built MLP and CNN models in Flax NNX with JIT-compiled training steps, and ran every configuration with three seeds.
- Compared Adam, RMSprop and plain SGD across three learning rates, and MLPs with one to four hidden layers.
- Added convolutional blocks one at a time, then BatchNorm, Dropout and both together.
- Trained the best CNN for 40 epochs with no augmentation, horizontal flips, and flips plus random crops, applied to training batches only.
- Logged every run as JSON and generated the figures and the ablation table from those logs.

## Outcome

- Test accuracy rose from 51.0% for the MLP baseline to 82.6% for a 621k-parameter, 3-block CNN.
- Convolutional blocks gave the largest single jump (+23 percentage points on validation) while using 2.5× fewer parameters than the MLP.
- BatchNorm plus Dropout added 2.7 points and made results across seeds four times more stable.
- Flip and crop augmentation added another 5.9 points at no extra runtime and closed the gap between training and validation accuracy.

## Stack

Python, JAX, Flax, Optax, NumPy, pandas, scikit-learn, Matplotlib, torchvision (data download only).
