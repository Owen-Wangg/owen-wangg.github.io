---
title: Sondera Studio
role: Solo build in C++
outcome: A Windows app that takes a singer from the first take to a finished song, with real-time pitch correction, harmonies, vocal cleanup, AI stem splitting, synths, mixing and mastering in one place.
metrics: ["125,000+ lines of C++", "2,500+ unit checks", "4 local AI models"]
tech: [C++20, JUCE 9, Tracktion Engine, CMake, ONNX Runtime, Python]
featured: true
date: 2026-12-12
ongoing: true
cover: ../../assets/projects/sonderastudio.png
coverAlt: "Sondera Studio's main window with its sample song open: an intro, verse, chorus and outro on the timeline, a guide melody and chords on their tracks, and the mixer underneath."
---

## What it is

A desktop digital audio workstation for people who sing over beats, built in C++20 on JUCE 9 and Tracktion Engine: about 130,000 lines across 527 source files, 153 of them DSP. Songs are recorded, processed and exported on your own computer and are never uploaded.

It started as a tool for my own recordings. Version 0.2.9 is the build I plan to launch with, and it isn't on sale yet. The repository is private, so there is no code link.

## Vocal DSP

- **Real-time pitch correction.** A YIN pitch detector runs on a downsampled copy of the input and updates about every 3 ms. Notes snap to the song's key and scale. In formant mode, the shifter flattens the voice's tone with an LPC filter, shifts the pitch, then puts the tone back, so the voice keeps its character.
- **Note-by-note editing.** A vocal editor shows each sung note as a block you can drag, with PSOLA pitch shifting.
- **Live harmonies.** Shifted copies of your own voice follow the key in your headphones while you sing.
- **Vocal alignment.** Dynamic time warping over the spectra lines a double up with the lead, WSOLA moves it in time, and an optional step matches its pitch.
- **Cleanup and repair.** One click takes out noise, clicks and breaths, and room echo when it measures some. There is also declipping, and a spectrogram view where you paint out a cough or buzz.
- **Learn a song.** Detects key and chords from a chromagram, then slows the song down, changes key, loops a section or mutes your part.

![The vocal editor: 53 sung notes drawn as blocks on a pitch grid in D minor, with the sung pitch as a thin line through them.](../../assets/projects/sonderastudio-editor.png)

## Local AI models

Each model runs offline. The larger ones download when you first need them and are checked against a pinned SHA-256 hash:

- **Stem splitting** with Demucs v4, through demucs.cpp.
- **AI noise removal** with DeepFilterNet 3.
- **Lyrics transcription** with whisper.cpp.
- **Sample tagging** with a small audio classifier on ONNX Runtime, inside the app.

## Also in the app

"Keep that!" turns what you just sang into a take when you forgot to press Record. There is also a piano roll, wave and keys synths, an SFZ sampler, a drum machine, a looper, voice to MIDI, a Duck Under effect that lowers one track when another plays, a binaural 3D headphone mix, speaker room correction from a measured sweep, EP and album mastering with matched loudness, chord-chart PDFs, three colour themes checked for WCAG contrast, and a phone remote that pairs with a 6-digit code.

## Engineering

- **Audio-thread rules.** The audio thread must never allocate or wait for a lock. A self-test plays all 40 of the app's effects and instruments while their knobs move and fails if one breaks the rule, including the lightweight locks `std::mutex` uses on Windows. It caught two that did, both now fixed, and Keys and Pads now take live notes without a lock.
- **Timeline drawing from about 60% of a core to 6%.** Playing a long song redrew the whole timeline 25 times a second. It now redraws only the strip under the playhead, and drawing a 20-minute take while recording dropped from up to 23% of a core to under 4%. Measured on Linux with software drawing, with a benchmark that checks partial redraws leave no wrong pixels.
- **Start-up from 16.3 to 2.6 seconds.** Measured on my laptop. JUCE was asking Windows about thousands of audio formats per device just to find a channel count, so I patched that step out for shared mode.
- **Nothing lost to a crash or a full drive.** I listed 16 ways a song or take could be lost and worked through them. A note beside the song marks a take in progress, so a recording cut off by a crash can be put back. Songs, sounds, exports and the licence now go through checked writes, because a save cut short by a full drive used to leave an empty file behind while reporting success.
- **Security hardening.** The phone remote uses TLS 1.2 only, and a stranger on the same Wi-Fi can't lock the singer's phone out. A song file from someone else can't make the app read other files or sign in to a network server, and shared sound and MIDI files can't use up the memory or hang the app.
- **Release work.** Ed25519 signature checks for updates, an Inno Setup installer with an automated install, upgrade and uninstall test, a licence system with a free tier, and bug reports that leave out song and track names.
- **A Mac build** passed its tests on a cloud Mac. It hasn't been released, and nobody has used it by hand yet.

## Testing

An offline C++ suite of 2,567 checks, all passing, runs every effect, instrument and analysis at every sample rate and block size and with broken audio, alongside pitch-detection and correction accuracy, key detection and file handling. The app's built-in self, song and performance tests add about 1,000 more checks, the unit tests and most of the self-test also run on Linux, and scripted Python UI steps drive the real Windows app with the mouse and take screenshots.

I've run two rounds of review across 15 areas, including architecture, security, DSP, performance, UX and tests, each with a written report and fixes. An earlier review of the DSP code turned up 31 bugs, and each fix came with its own unit test.
