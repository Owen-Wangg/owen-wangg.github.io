---
title: Autonomous F1TENTH Car
role: Sign-reaction behaviour, 3-point turn and emergency-braking tuning
outcome: A 1/10-scale autonomous car that reacts to traffic signs detected by YOLOv8 and brakes on LIDAR time-to-collision.
metrics: ["5 sign behaviours", "6,500+ training images"]
tech: [Python, ROS 2, YOLOv8, Jetson Nano, LIDAR, Intel RealSense]
githubUrl: https://github.com/owen-wangg/autonomous-racing
featured: true
date: 2025-09-01
diagram: f1tenth
---

## The car

An autonomous navigation stack in ROS 2 on a Jetson Nano, using a Hokuyo 10LX 2D LIDAR and an Intel RealSense D435i camera. It follows walls, detects traffic signs with the team's YOLOv8 model (trained on 6,500+ images), and brakes automatically on LIDAR time-to-collision.

## My part

- **Sign-reaction node.** I implemented the node that turns detections into behaviour: stop for 3 seconds, slow down to yield, shift the wall-following centreline to keep right, a 3-point turn at no-through signs, and stop after the finish flag. Teammates later hardened the turn and added per-sign debouncing.
- **3-point turn and launch.** The initial 3-point-turn logic, the project launch file, and helped set up the sign-detector node.
- **Emergency braking.** Tuned the time-to-collision thresholds, speed and LIDAR beam-masking size through repeated track testing, and helped with dynamic speed control in wall following.
- **Data.** Helped annotate the sign dataset in Roboflow.

Sign detection model: <a href="https://github.com/owen-wangg/vehicle-sign-detection" target="_blank" rel="noopener noreferrer">vehicle-sign-detection<span class="visually-hidden"> (opens in a new tab)</span></a>.
