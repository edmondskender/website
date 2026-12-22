---
title: Bachelorarbeit – Überparametrisierung & Generalisierung
org: OTH Regensburg
period: '2026'
summary: Experimentelle Untersuchung des Einflusses von Modellkomplexität, Interpolation und Überparametrisierung auf die Generalisierung, einschließlich Double Descent.
tags: [Double Descent, ridgeless Regression, Random Fourier Features, MLP, MNIST]
filter: ml theory
featured: true
order: 7
---

## Kontext

Bachelorarbeit in Künstliche Intelligenz und Data Science an der OTH Regensburg: *Experimentelle Untersuchung von Modellkomplexität, Interpolation und Generalisierung in überparametrisierten Machine-Learning-Modellen.* Bewertet mit 1,3.

## Problem

Der klassischen Intuition nach sollten Modelle mit mehr Parametern als Datenpunkten überfitten. Moderne Netze interpolieren ihre Trainingsdaten regelmäßig und generalisieren trotzdem. Die Arbeit untersucht, wann und warum das geschieht.

## Vorgehen

- **Synthetische Regression:** ein Latent-Space-Modell mit ridgeless Least Squares im unterparametrisierten, interpolierenden und überparametrisierten Bereich, mit variierender Stichprobengröße, Zielrauschen und L2-Regularisierung.
- **Nichtlineare Klassifikation auf MNIST:** Random Fourier Features (feste Repräsentationen) im Vergleich mit einem MLP mit einem Hidden Layer (gelernte Repräsentationen).

## Ergebnis

- Der Zusammenhang zwischen Komplexität und Generalisierung ist nicht monoton: Der Testfehler zeigt eine vollständige Double-Descent-Kurve mit deutlichem Peak an der Interpolationsschwelle und starkem Rückgang dahinter.
- Stärkeres Rauschen verstärkt den Peak; L2-Regularisierung entfernt ihn weitgehend, ohne die Modellgröße zu ändern.
- Random Fourier Features zeigen deutlichen Double Descent; breitere MLPs verbessern sich nach Erreichen der Interpolation weiter.
- Insgesamt bedeutet Überparametrisierung nicht zwangsläufig schlechte Generalisierung. Der Effekt hängt von Bereich, Repräsentation, Daten, Schätzer, Regularisierung und Trainingsverfahren ab.

## Technologien

Python, NumPy, pandas, PyTorch, scikit-learn, Matplotlib.
