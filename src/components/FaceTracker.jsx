
import { useEffect, useRef, useState } from "react";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

function FaceTracker({ videoRef, canvasRef, cameraOn }) {
  const landmarkerRef = useRef(null);
  const animationRef = useRef(null);
  const faceDetectedRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [faceDetected, setFaceDetected] = useState(false);
  const [error, setError] = useState("");

  // 1. Initialize MediaPipe FaceLandmarker
  useEffect(() => {
    let cancelled = false;
    let createdLandmarker = null;

    const initializeFaceLandmarker = async () => {
      try {
        setLoading(true);
        setError("");

        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );

        createdLandmarker = await FaceLandmarker.createFromOptions(
          vision,
          {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
              delegate: "GPU",
            },
            runningMode: "VIDEO",
            numFaces: 1,
          }
        );

        if (cancelled) {
          createdLandmarker.close();
          return;
        }

        landmarkerRef.current = createdLandmarker;
        setLoading(false);
      } catch (err) {
        console.error("FaceLandmarker initialization error:", err);
        if (!cancelled) {
          setError("Could not initialize face detection.");
          setLoading(false);
        }
      }
    };

    initializeFaceLandmarker();

    return () => {
      cancelled = true;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
    };
  }, []);

  // 2. Detect face and draw landmarks
  useEffect(() => {
    if (!cameraOn || loading || !landmarkerRef.current) {
      if (!cameraOn) {
        setFaceDetected(false);
        faceDetectedRef.current = false;

        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");

        if (ctx && canvas) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
      return;
    }

    let active = true;

    const detectFace = () => {
      if (!active) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const landmarker = landmarkerRef.current;

      if (
        !video ||
        !canvas ||
        !landmarker ||
        video.readyState < 2
      ) {
        animationRef.current = requestAnimationFrame(detectFace);
        return;
      }

      // Match canvas dimensions with video dimensions
      if (
        canvas.width !== video.videoWidth ||
        canvas.height !== video.videoHeight
      ) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const ctx = canvas.getContext("2d");

      // Clear previous frame
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Run face detection
      const results = landmarker.detectForVideo(
        video,
        performance.now()
      );

      if (results.faceLandmarks?.length > 0) {
        const landmarks = results.faceLandmarks[0];

        // Five important facial landmark indexes
        const points = [10, 1, 152, 33, 263];

        // Draw green dots only
        points.forEach((index) => {
          const point = landmarks[index];

          const x = point.x * canvas.width;
          const y = point.y * canvas.height;

          ctx.beginPath();
          ctx.arc(x, y, 6, 0, 2 * Math.PI);
          ctx.fillStyle = "#00ff00";
          ctx.fill();
        });

        if (!faceDetectedRef.current) {
          faceDetectedRef.current = true;
          setFaceDetected(true);
        }
      } else {
        if (faceDetectedRef.current) {
          faceDetectedRef.current = false;
          setFaceDetected(false);
        }
      }

      // Continue detection
      animationRef.current = requestAnimationFrame(detectFace);
    };

    detectFace();

    return () => {
      active = false;

      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [cameraOn, loading, videoRef, canvasRef]);

  return (
    <div className="face-status">
      {loading && <p>Loading face detection...</p>}
      {error && <p>{error}</p>}
      {!loading && !error && (
        <p>
          {faceDetected ? "Face detected" : "No face detected"}
        </p>
      )}
    </div>
  );
}

export default FaceTracker;
