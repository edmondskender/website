---
title: Bachelor Thesis – Overparameterization & Generalization
org: OTH Regensburg
period: '2026'
summary: An experimental study of how model complexity, interpolation and overparameterization affect generalization, including double descent.
tags: [double descent, ridgeless regression, random Fourier features, MLP, MNIST]
filter: ml theory
featured: true
order: 5
---

## Context

Bachelor thesis in Artificial Intelligence and Data Science at OTH Regensburg: *Experimental Investigation of Model Complexity, Interpolation, and Generalization in Overparameterized Machine Learning Models.* Graded 1.3 (German scale).

## Problem

Classical intuition says that models with more parameters than data points should overfit. Modern networks routinely interpolate their training data and still generalize. The thesis asks when and why that happens.

## Approach

- **Synthetic regression:** a latent-space model with ridgeless least squares across the under-parameterized, interpolation and over-parameterized regimes, varying sample size, target noise and L2 regularization.
- **Nonlinear classification on MNIST:** random Fourier features (fixed representations) compared with a one-hidden-layer MLP (learned representations).

## Outcome

- The relation between complexity and generalization is not monotonic: test error shows a full double-descent curve, with a sharp peak at the interpolation threshold and a strong decrease beyond it.
- More noise amplifies the peak; L2 regularization largely removes it without changing model size.
- Random Fourier features show clear double descent; wider MLPs keep improving after reaching interpolation.
- Overall: overparameterization does not necessarily imply poor generalization. The effect depends on regime, representation, data, estimator, regularization and training procedure.

## Stack

Python, NumPy, pandas, PyTorch, scikit-learn, Matplotlib.
