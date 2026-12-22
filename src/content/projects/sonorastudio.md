---
title: SonoraStudio
role: Solo build in C++
outcome: An offline Windows digital audio workstation for recording vocals, with real-time pitch correction, vocal cleanup, a piano roll, synths, mixing and mastering in one app.
metrics: ["100,000+ lines of C++", "860+ DSP test checks", "Signed updates"]
tech: [C++20, JUCE 8, Tracktion Engine, CMake, Python]
date: 2026-12-12
ongoing: true
---

## What it is

A desktop digital audio workstation built in C++20 on JUCE 8 and Tracktion Engine, about 106,000 lines across 430+ source files, 140 of them DSP. Everything runs locally: recording, real-time pitch correction, vocal cleanup and alignment, a piano roll, synths, mixing and mastering.

The repository is private, so there is no code link.

## DSP features

- **Phone-recording import.** A chirp-based sync lines up a take recorded on a phone with the song.
- **Spectral repair.** A spectrogram view where you paint out a cough, buzz or click, with undo.
- **Speaker room correction.** Plays a sweep, measures the room and tames bass booms on the monitors.
- **3D headphone mix.** Places each track around the listener's head with binaural processing, with a headphone-mix export.
- **EP and album mastering.** Orders songs, sets gaps and matches loudness and tone across them in one tagged export.

## Getting it ready for release

- **Signed updates.** The in-app updater checks an Ed25519 signature over the update manifest and the installer's Authenticode signature, refuses non-HTTPS URLs and rejects zip entries that would write outside the target folder.
- **Licensing and installer.** A licence module with free and paid tiers, and an Inno Setup installer.
- **Licence-clean dependencies.** I switched time-stretching from an LGPL library to an MIT one.
- **Bug hunt.** Code reviews turned up over 100 findings across the app, DSP, networking and UI, which I triaged and fixed in batches, including keeping the audio thread free of allocation and locks.

## Testing

An offline C++ test suite of 860+ checks covers pitch detection and correction accuracy, key detection and effects. The app also has built-in self, song and performance tests, and scripted Python UI tests drive the built app with the real mouse.
