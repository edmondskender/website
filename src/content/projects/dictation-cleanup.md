---
title: Dictation Cleanup – a Fine-tuned Local LLM
org: Personal project
period: 12/2026
summary: A 2B language model fine-tuned with LoRA that cleans up German dictation on my laptop in 132 ms, without rewording it or answering it.
tags: [LoRA, QLoRA, Qwen3.5, Hugging Face TRL, PEFT, llama.cpp, MLflow, knowledge distillation]
filter: nlp
metric: 5.3% WER · 132 ms
featured: true
order: 2
links:
  - label: Code and results on GitHub
    href: https://github.com/edmondskender/diktat-aufraeumer
---

<a class="project__media" href="https://github.com/edmondskender/diktat-aufraeumer" rel="noopener">
  <img src="/projects/dictation-cleanup.svg" width="1080" height="224" alt="An invented German dictation before and after cleanup: a filler word and a self-correction are removed, a number, a misheard technical term and punctuation are fixed, every other word stays. Opens the code on GitHub." />
</a>

## Context

Personal project. I dictate a lot in German with the app Hex, which runs speech recognition (Parakeet) on my laptop. The raw text keeps every "ähm", every slip and every misheard technical term. A small language model now cleans each dictation locally before it is pasted, so no text leaves the laptop.

## Problem

The cleanup has to be strict: remove filler words and repetitions, resolve self-corrections, fix punctuation, numbers and technical terms, but never reword, shorten or reorder. And if a dictation is a question or an instruction, the model must clean it, not answer it. All of that has to finish in about 0.3 s, or dictating feels slow.

## Approach

- **Data:** a teacher model (Claude) turned my own dictations and synthetic ones in the same style into 3,197 pairs of raw and clean text, following a written style guide. 150 real dictations were frozen as a test set before any training and never used for it.
- **Model:** Qwen3.5-2B fine-tuned with LoRA using Hugging Face TRL and PEFT, training only 1.6% of the weights. Runs were tracked in MLflow on a university GPU server.
- **LoRA vs. QLoRA:** trained both on the same data. QLoRA needed 2.7 instead of 5.1 GB of GPU memory, but took 14.5 instead of 4.5 minutes and was slightly less accurate, so plain LoRA won for a model this small.
- **Serving:** the adapter was merged into the base model and exported as a 2 GB GGUF file for llama.cpp, which runs as a background service on the laptop GPU (RTX 3080 Ti). A Hex transformation sends each dictation there and pastes the raw text if there is no answer within 1 s.
- **Speed:** the output is almost a copy of the input, so lookup decoding proposes the next words straight from the raw text and the model checks several at once. The output stays the same, but the time is cut in half.
- **Baselines:** the same 2B, 4B and 9B models without training, and a small encoder I trained that only decides which words to keep.

## Outcome

- On 150 real dictations not seen in training: 5.3% word error rate (raw text 6.8%, untrained 9B 12.2%), 93% correct punctuation and 89% correct technical terms, ahead of every untrained model.
- Without training, the 2B answered every second dictation instead of cleaning it. After 4.5 minutes of training it does so for 0.7%.
- 132 ms for a typical dictation, and 143 of 150 dictations finish within 430 ms. Measured overhead outside the model (script, HTTP, JSON) is only 2–10 ms.
- The keep-or-delete encoder came surprisingly close (5.2% WER in 30 ms on a CPU), but it cannot fix numbers or misheard terms.
- Known limits: the reference answers for the test set are drafts from a different model (Gemini) that were not checked by hand. Dictations and audio are never published; the example above is invented.

## Stack

Python, PyTorch, Hugging Face TRL, PEFT, bitsandbytes, MLflow, llama.cpp (GGUF, CUDA), Claude and Gemini APIs, Hex.
