---
title: SonoraStudio
role: Solo build in C++
outcome: An offline Windows digital audio workstation for recording vocals, with real-time pitch correction, harmonies, vocal alignment and cleanup, AI stem splitting and noise removal, synths, mixing and mastering in one app.
metrics: ["100,000+ lines of C++", "860+ DSP test checks", "4 local AI models"]
tech: [C++20, JUCE 8, Tracktion Engine, CMake, ONNX Runtime, Python]
date: 2026-12-12
ongoing: true
---

## What it is

A desktop digital audio workstation built in C++20 on JUCE 8 and Tracktion Engine: about 106,000 lines across 437 source files, 140 of them DSP. Everything runs on your own computer, with no cloud service.

The repository is private, so there is no code link.

## Vocal DSP

- **Real-time pitch correction.** A YIN pitch detector runs on a downsampled copy of the input and updates about every 3 ms. Notes snap to the song's key and scale. In formant mode, the shifter flattens the voice's tone with an LPC filter, shifts the pitch, then puts the tone back, so the voice keeps its character.
- **Note-by-note editing.** A vocal editor shows each sung note as a blob you can drag, with PSOLA pitch shifting.
- **Live harmonies.** Shifted copies of your own voice follow the key in your headphones while you sing.
- **Vocal alignment.** Dynamic time warping over the spectra lines a double up with the lead, WSOLA moves it in time, and an optional step matches its pitch.
- **Cleanup and repair.** Declipping, vocal cleanup, and a spectrogram view where you paint out a cough, buzz or click.
- **Learn a song.** Detects key and chords from a chromagram, then slows the song down, changes key, loops a section or mutes your part.

## Local AI models

Each model downloads once, is checked against a pinned SHA-256 hash and then runs offline:

- **Stem splitting** with Demucs v4, through demucs.cpp.
- **AI noise removal** with DeepFilterNet 3.
- **Lyrics transcription** with whisper.cpp.
- **Sample tagging** with a small audio classifier on ONNX Runtime, inside the app.

## Also in the app

A piano roll, wave and keys synths, an SFZ sampler, a drum machine, a looper, voice to MIDI, a binaural 3D headphone mix, speaker room correction from a measured sweep, EP and album mastering with matched loudness, chord-chart PDFs, collaboration packs of stems and MIDI, and a phone remote that pairs over local HTTPS with a 6-digit code.

## Engineering

- **Audio-thread rules.** The audio thread never allocates or locks; buffers are set up in advance. The DSP lives in engine-free code, so the unit tests can run it on its own, and the built-in effects are Tracktion plugins on top.
- **Getting it ready for release.** I built Ed25519-signed update checks, which reject every update until the release key is added. I also added an Authenticode check on downloaded installers, HTTPS-only update URLs, a fix for zip entries that could write outside their folder, a crash handler that records the call stack, and an Inno Setup installer. I switched time-stretching from an LGPL library to an MIT one.
- **Bug hunt.** Five parallel code reviews turned up 119 findings across the app, DSP, networking and UI, which I triaged and worked through in three rounds of fixes, with more review rounds after that.

## Testing

An offline C++ suite of 860+ checks covers pitch detection and correction accuracy, key detection and effects. The app has built-in self, song and performance tests, and about 90 scripted Python UI steps drive the real Windows app and take screenshots.
