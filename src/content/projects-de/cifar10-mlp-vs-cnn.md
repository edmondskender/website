---
title: CIFAR-10 – MLP vs. CNN
org: M.Sc.-Modul Modern Machine Learning
period: '2026'
summary: 'Eine Ablationsstudie auf CIFAR-10 in JAX und Flax: von einer MLP-Baseline mit 51 % bis zu einem kompakten, regularisierten CNN mit 82,6 % Testgenauigkeit.'
tags: [JAX, Flax, Optax, scikit-learn, CNN, Ablationsstudie]
filter: computer vision
metric: 82,6 % Test
featured: true
order: 8
---

## Kontext

Miniprojekt im M.Sc.-Modul Modern Machine Learning an der Universität Regensburg: Bilderkennung auf CIFAR-10, 60.000 kleine natürliche Bilder in zehn Klassen. Einzelprojekt.

## Problem

Wie weit kommt ein einfaches, von Grund auf trainiertes Modell auf CIFAR-10, und welcher Anteil des Gewinns entfällt auf welche Designentscheidung? Jeder Schritt sollte einzeln gemessen werden, mit einer fairen Trennung zwischen Validierungs- und Testdaten.

## Vorgehen

- Aufteilung der 50.000 Trainingsbilder in 45.000 für das Training und 5.000 für die Validierung (stratifiziert); die 10.000 Testbilder blieben bis zum finalen Modell unberührt.
- Standardisierung der Pixel pro Kanal ausschließlich mit Statistiken aus dem Trainingssplit.
- Aufbau von MLP- und CNN-Modellen in Flax NNX mit JIT-kompilierten Trainingsschritten; jede Konfiguration wurde mit drei Seeds ausgeführt.
- Vergleich von Adam, RMSprop und einfachem SGD über drei Lernraten sowie von MLPs mit ein bis vier Hidden Layern.
- Schrittweises Hinzufügen von Convolutional Blocks, danach BatchNorm, Dropout und beides gemeinsam.
- Training des besten CNN für 40 Epochen ohne Augmentation, mit horizontalen Flips sowie mit Flips und zufälligen Crops, jeweils nur auf Trainingsbatches.
- Protokollierung jedes Laufs als JSON und Erzeugung der Diagramme und Ablationstabelle aus diesen Logs.

## Ergebnis

- Die Testgenauigkeit stieg von 51,0 % für die MLP-Baseline auf 82,6 % für ein CNN mit drei Blöcken und 621.000 Parametern.
- Convolutional Blocks brachten den größten Einzelsprung (+23 Prozentpunkte auf der Validierung) und benötigten dabei 2,5-mal weniger Parameter als das MLP.
- BatchNorm plus Dropout steuerte 2,7 Punkte bei und machte die Ergebnisse über die Seeds viermal stabiler.
- Flip- und Crop-Augmentation brachte weitere 5,9 Punkte ohne zusätzliche Laufzeit und verkleinerte die Lücke zwischen Trainings- und Validierungsgenauigkeit.

## Technologien

Python, JAX, Flax, Optax, NumPy, pandas, scikit-learn, Matplotlib, torchvision (nur Datendownload).
