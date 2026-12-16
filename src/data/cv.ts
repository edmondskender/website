/**
 * Projects on the CV (scripts/build_cv.py), in this order. Title, org, period
 * and summary come from the project files in src/content/projects; this file
 * adds what only the CV needs: the stack line, optional English overrides and
 * the German text. Work done in a job (BMW, Witt, UKR, Gitea) is left out here
 * because the CV covers it under experience.
 */

export interface CvProject {
  id: string;
  /** Tools, as one line. */
  stack: string;
  /** English overrides; by default the project's org and summary. */
  en?: { org?: string; text?: string };
  de: { title: string; org?: string; text: string };
}

export const cvProjects: CvProject[] = [
  {
    id: 'rock-paper-scissors',
    stack: 'Python, PyTorch, MLflow, ONNX, FastAPI, Docker, GitHub Actions, Google Cloud Run',
    en: {
      text: 'Webcam game with a self-trained hand-gesture detector (Faster R-CNN, 0.933 mAP@0.5 on people not seen in training), taken from raw data to a live demo: tracked training, model release by quality and latency limits, and automated tests and deployment.',
    },
    de: {
      title: 'Schere, Stein, Papier – End-to-End-ML',
      org: 'Eigenes Projekt',
      text: 'Webcam-Spiel mit selbst trainiertem Handgesten-Detektor (Faster R-CNN, 0,933 mAP@0.5 auf Personen, die im Training nicht vorkamen), von den Rohdaten bis zur Live-Demo: protokolliertes Training, Modellfreigabe nach Qualitäts- und Latenzgrenzen sowie automatisierte Tests und Deployment.',
    },
  },
  {
    id: 'bachelor-thesis-overparameterization',
    stack: 'Python, PyTorch, NumPy, scikit-learn, pandas',
    en: {
      org: 'OTH Regensburg · grade 1.3',
      text: 'Experimental study of model complexity, interpolation and generalization: double descent in ridgeless regression and on MNIST with random Fourier features vs. MLPs.',
    },
    de: {
      title: 'Bachelorarbeit – Overparameterization & Generalization',
      org: 'OTH Regensburg · Note 1,3',
      text: 'Experimentelle Studie zu Modellkomplexität, Interpolation und Generalisierung: Double Descent bei Ridgeless Regression sowie auf MNIST mit Random Fourier Features im Vergleich zu MLPs.',
    },
  },
  {
    id: 'cifar10-mlp-vs-cnn',
    stack: 'JAX, Flax, Optax, scikit-learn',
    en: {
      text: 'Ablation study from an MLP baseline (51.0%) to a compact, regularised CNN (82.6% test accuracy): optimisers, depth, convolutional blocks, BatchNorm, Dropout and data augmentation, three seeds each.',
    },
    de: {
      title: 'CIFAR-10 – MLP vs. CNN',
      org: 'M.Sc.-Kurs Modern Machine Learning',
      text: 'Ablationsstudie von einer MLP-Baseline (51,0 %) bis zu einem kompakten, regularisierten CNN (82,6 % Test-Accuracy): Optimierer, Tiefe, Convolutional-Blöcke, BatchNorm, Dropout und Data Augmentation, jeweils mit drei Seeds.',
    },
  },
  {
    id: 'schula-handwriting',
    stack: 'Python, YOLO, OpenCV',
    en: {
      org: 'OTH Regensburg · team project of five',
      text: 'My part: annotated handwritten student texts and trained a YOLO detector for crossed-out words, placed before OCR in a pipeline that matches answers to a marking scheme; it clearly improved OCR accuracy.',
    },
    de: {
      title: 'Schula – Erkennung durchgestrichener Wörter in Handschrift',
      org: 'OTH Regensburg · Teamprojekt mit fünf Personen',
      text: 'Mein Teil: Annotation handschriftlicher Schülertexte und Training eines YOLO-Detektors für durchgestrichene Wörter, der vor der OCR in einer Pipeline sitzt, die Antworten einem Erwartungshorizont zuordnet; die OCR-Genauigkeit stieg dadurch deutlich.',
    },
  },
  {
    id: 'cpp-image-class',
    stack: 'C++, png++',
    de: {
      title: 'Eigene Bildklasse in C++',
      text: 'Eine RGB-Bildklasse mit PNG-Laden und -Speichern, Pixelzugriff, manueller Speicherverwaltung sowie Copy- und Move-Semantik.',
    },
  },
  {
    id: 'dfa-cpp',
    stack: 'C++, CMake',
    de: {
      title: 'Deterministischer endlicher Automat in C++',
      text: 'Eine C++-Klasse, die einen deterministischen endlichen Automaten aus einer Textdatei lädt und prüft, ob Eingabewörter akzeptiert werden.',
    },
  },
];
