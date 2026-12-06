# MemeCam

**Turn ordinary webcam videos into meme reactions!**

MemeCam is a real-time face and hand gesture recognition web application that makes everyday webcam interactions more entertaining. It detects facial expressions and hand gestures using computer vision and automatically displays matching meme images over the user's face.

The idea is simple: instead of recording another ordinary talking video or storytime, make it more fun with meme reactions that appear as you talk, smile, wink, or make gestures.

## Features

- **Real-time Face Detection:** Detects faces and tracks facial landmarks using MediaPipe.
- **Facial Expression Recognition:** Recognizes expressions such as smiling, laughing, winking, and opening the mouth.
- **Hand Gesture Recognition:** Detects hand gestures such as:
  - Heart gesture
  - Time-out gesture
  - Open palm
  - Covering the nose
- **Automatic Meme Overlays:** Displays a matching meme image based on the detected expression or gesture.
- **Gesture Stabilization:** Uses consecutive frame checks to reduce accidental gesture triggers.
- **Live Webcam Preview:** Displays the camera feed with real-time detection and meme overlays.

## Tech Stack

| Technology | Purpose |
|---|---|
| React | Building the user interface |
| Vite | Development server and build tool |
| JavaScript | Application logic |
| MediaPipe Tasks Vision | Face and hand landmark detection |
| HTML Canvas | Drawing landmarks and meme overlays |
| CSS | Styling and layout |

## How It Works

1. The application accesses the user's webcam.
2. MediaPipe Face Landmarker detects facial landmarks and expression-related blendshape scores.
3. MediaPipe Hand Landmarker tracks hand landmarks.
4. Custom JavaScript logic identifies specific expressions and gestures.
5. A stabilization mechanism checks detected gestures across multiple frames.
6. The matching meme image is drawn over the detected face using HTML Canvas.

## Getting Started

### Prerequisites

- Node.js
- npm
- A webcam
- A modern browser with camera access support

### Installation

1. Clone the repository:

   ```bash
   git clone (https://github.com/Harshitasinghbisht/MemeCam)
   ```

2. Navigate to the project directory:

   ```bash
   cd memecam
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL displayed in your terminal and allow webcam access.

## Project Structure

```text
memecam/
├── public/
├── src/
│   ├── assets/
│   │   └── meme/
│   ├── components/
│   │   ├── FaceTracker.jsx
│   │   └── Webcam.jsx
│   ├── App.jsx
│   └── main.jsx
├── package.json
└── vite.config.js
```

*The structure above highlights the main files; your actual project may contain additional files.*

## Current Status

MemeCam currently supports real-time face and hand tracking, expression recognition, gesture detection, and automatic meme overlays.

## Future Improvements

- Record webcam videos with microphone audio.
- Include meme overlays in recorded videos.
- Preview, download, and retake recordings.
- Add more facial expressions and hand gestures.
- Improve the UI and make it responsive.
- Add more meme packs and customization options.

## Why MemeCam?

The goal is to make ordinary webcam videos more expressive and entertaining. By combining computer vision with creative meme overlays, MemeCam turns natural facial expressions and hand movements into fun reactions in real time.

---

**Built with React, JavaScript and MediaPipe.**
