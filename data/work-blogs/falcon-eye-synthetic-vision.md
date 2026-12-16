---
label: Work Blog
date: December 6, 2026
title: Falcon Eye — Rendering terrain offline on constrained hardware
excerpt: How I built a compression and tiling pipeline to render a 40+ GB terrain dataset at 30 FPS on an STM32H745I-DISCO board.
---
# Falcon Eye — Rendering terrain offline on constrained hardware

![Falcon Eye terrain display](assets/work/falcon-eye/falcon-app.jpg)

I co-founded Falcon Eye to build an aircraft synthetic-vision system. The problem that kept my attention was fairly concrete: we had more than 40 GB of terrain data, an embedded board, and no internet connection to fall back on.

## The memory problem

Loading the whole dataset was out of the question. I built the terrain compression and tiling pipeline so we could keep the source data offline and load only what the current view needed.

The pipeline compresses terrain tiles for storage, then loads and decompresses them as needed. The system has to decide what data is useful now, what will be needed next, and what can leave memory.

## The rendering budget

We reached 30 frames per second on an STM32H745I-DISCO board. That result depended on treating data movement and rendering as one systems problem. A renderer cannot make up for terrain that has not arrived in memory in time.

## The question I kept

Falcon Eye got me interested in the decisions runtimes make about where work runs, when it runs, and what data needs to move. I later worked on a much shorter response budget at Apple, and I’m now exploring related questions through BHive and Shardwise.

The hardware changes. I keep coming back to compute, memory, and latency.
