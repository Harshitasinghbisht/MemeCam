
import { useEffect, useRef, useState } from "react";
import {
  FaceLandmarker,
  FilesetResolver,
  HandLandmarker,
} from "@mediapipe/tasks-vision";

import OpenMouthImage from "../assets/meme/open_mouth.jpeg";
import CoverNoseImage from "../assets/meme/cover_nose.jpeg";
import HandsUpImage from "../assets/meme/hand_up.jpeg";
import HeartImage from "../assets/meme/heart.jpeg";
import TimeOutImage from "../assets/meme/time_out.jpeg";

// --------------------------------
// 1. FACIAL EXPRESSION DETECTION
// --------------------------------

function detectExpression(categories) {
  const scores = Object.fromEntries(
    categories.map((item) => [item.categoryName, item.score])
  );

  const leftClosed = scores.eyeBlinkLeft > 0.42;
  const rightClosed = scores.eyeBlinkRight > 0.42;

  const smiling =
    scores.mouthSmileLeft > 0.7 &&
    scores.mouthSmileRight > 0.7;

  const mouthOpen = scores.jawOpen > 0.2;

  if (leftClosed && !rightClosed) return "left_wink";
  if (rightClosed && !leftClosed) return "right_wink";
  if (smiling && mouthOpen) return "laughing";
  if (smiling) return "smiling";
  if (mouthOpen) return "open_mouth";

  return "neutral";
}

// Stabilize facial expressions
function createStableDetector(requiredFrames = 5) {
  let candidateExpression = "neutral";
  let currentExpression = "neutral";
  let count = 0;

  return (newExpression) => {
    if (newExpression === candidateExpression) {
      count++;
    } else {
      candidateExpression = newExpression;
      count = 1;
    }

    if (count >= requiredFrames) {
      currentExpression = candidateExpression;
    }

    return currentExpression;
  };
}

// --------------------------------
// 2. HAND / FINGER DETECTION
// --------------------------------

function getAngle(a, b, c) {
  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) -
    Math.atan2(a.y - b.y, a.x - b.x);

  let angle = Math.abs(radians * (180 / Math.PI));

  if (angle > 180) {
    angle = 360 - angle;
  }

  return angle;
}

function getFingerStates(landmarks) {
  const thumbAngle = getAngle(
    landmarks[2],
    landmarks[3],
    landmarks[4]
  );

  return {
    thumb: thumbAngle > 140,
    index: landmarks[8].y < landmarks[6].y,
    middle: landmarks[12].y < landmarks[10].y,
    ring: landmarks[16].y < landmarks[14].y,
    pinky: landmarks[20].y < landmarks[18].y,
  };
}

// Detect open palm
function detectHandGesture(landmarks) {
  const fingers = getFingerStates(landmarks);

  const openPalm =
    fingers.thumb &&
    fingers.index &&
    fingers.middle &&
    fingers.ring &&
    fingers.pinky;

  if (openPalm) return "hand_up";

  return "none";
}

// --------------------------------
// 3. HAND ORIENTATION DETECTION
// --------------------------------

function getHandOrientation(landmarks) {
  const wrist = landmarks[0];
  const middleMcp = landmarks[9];

  const dx = middleMcp.x - wrist.x;
  const dy = middleMcp.y - wrist.y;

  const angle = Math.abs(
    Math.atan2(dy, dx) * (180 / Math.PI)
  );

  return {
    horizontal: angle < 30 || angle > 150,
    vertical: angle > 60 && angle < 120,
    angle,
  };
}

function getDistance(point1, point2) {
  const dx = point1.x - point2.x;
  const dy = point1.y - point2.y;

  return Math.sqrt(dx * dx + dy * dy);
}

// --------------------------------
// 4. HAND GESTURE DETECTION
// --------------------------------

// Referee T gesture
function detectTimeOutGesture(hands) {
  if (hands.length !== 2) return "none";

  const first = getHandOrientation(hands[0]);
  const second = getHandOrientation(hands[1]);

  let horizontalHand;
  let verticalHand;

  if (first.horizontal && second.vertical) {
    horizontalHand = hands[0];
    verticalHand = hands[1];
  } else if (second.horizontal && first.vertical) {
    horizontalHand = hands[1];
    verticalHand = hands[0];
  } else {
    return "none";
  }

  const horizontalY =
    (horizontalHand[0].y + horizontalHand[9].y) / 2;

  const verticalY =
    (verticalHand[0].y + verticalHand[9].y) / 2;

  if (horizontalY < verticalY) return "time_out";

  return "none";
}

// Heart gesture
function detectHeartGesture(hands) {
  if (hands.length !== 2) return "none";

  const firstHand = hands[0];
  const secondHand = hands[1];

  const indexDistance = getDistance(
    firstHand[8],
    secondHand[8]
  );

  const thumbDistance = getDistance(
    firstHand[4],
    secondHand[4]
  );

  if (indexDistance < 0.11 && thumbDistance < 0.11) {
    return "heart";
  }

  return "none";
}

// Cover nose gesture
function detectCoverNoseGesture(hands, faceLandmarks) {
  if (hands.length !== 2 || !faceLandmarks) {
    return "none";
  }

  const nose = faceLandmarks[1];
  const upperLip = faceLandmarks[13];
  const lowerLip = faceLandmarks[14];

  const faceCenterY =
    (nose.y + upperLip.y + lowerLip.y) / 3;

  const isHandNearFace = (landmarks) => {
    const wrist = landmarks[0];
    const indexMcp = landmarks[5];
    const pinkyMcp = landmarks[17];

    const palmCenterX =
      (wrist.x + indexMcp.x + pinkyMcp.x) / 3;

    const palmCenterY =
      (wrist.y + indexMcp.y + pinkyMcp.y) / 3;

    const dx = palmCenterX - nose.x;
    const dy = palmCenterY - faceCenterY;

    const distance = Math.sqrt(dx * dx + dy * dy);

    return distance < 0.18;
  };

  const firstNear = isHandNearFace(hands[0]);
  const secondNear = isHandNearFace(hands[1]);

  if (firstNear && secondNear) {
    return "cover_nose";
  }

  return "none";
}

// --------------------------------
// 5. STABILIZE HAND GESTURES
// --------------------------------

function createStableGestureDetector(requiredFrames = 8) {
  let candidate = "none";
  let stableGesture = "none";
  let count = 0;

  return (newGesture) => {
    if (newGesture === candidate) {
      count++;
    } else {
      candidate = newGesture;
      count = 1;
    }

    if (count >= requiredFrames) {
      stableGesture = candidate;
    }

    return stableGesture;
  };
}

// --------------------------------
// 6. FACE TRACKER COMPONENT
// --------------------------------

function FaceTracker({ videoRef, canvasRef, cameraOn }) {
  const landmarkerRef = useRef(null);
  const handLandmarker = useRef(null);

  const animationRef = useRef(null);
  const faceDetectedRef = useRef(false);

  const lastHandGesture = useRef("none");

  const memeImagesRef = useRef({});

  const stableDetector = useRef(createStableDetector(5));

  const stableHandGesture = useRef(
    createStableGestureDetector(8)
  );

  const [loading, setLoading] = useState(true);
  const [faceDetected, setFaceDetected] = useState(false);
  const [error, setError] = useState("");

  // --------------------------------
  // 7. LOAD MEME IMAGES
  // --------------------------------

  useEffect(() => {
    const images = {
      open_mouth: OpenMouthImage,
      cover_nose: CoverNoseImage,
      hand_up: HandsUpImage,
      heart: HeartImage,
      time_out: TimeOutImage,
    };

    Object.entries(images).forEach(([name, src]) => {
      const image = new Image();

      image.onload = () => {
        memeImagesRef.current[name] = image;
      };

      image.src = src;
    });

    return () => {
      memeImagesRef.current = {};
    };
  }, []);

  // --------------------------------
  // 8. INITIALIZE MEDIAPIPE MODELS
  // --------------------------------

  useEffect(() => {
    let cancelled = false;

    let createdFaceLandmarker = null;
    let createdHandLandmarker = null;

    const initializeLandmarkers = async () => {
      try {
        setLoading(true);
        setError("");

        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );

        createdFaceLandmarker =
          await FaceLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
              delegate: "GPU",
            },
            runningMode: "VIDEO",
            numFaces: 1,
            outputFaceBlendshapes: true,
          });

        createdHandLandmarker =
          await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
              delegate: "GPU",
            },
            runningMode: "VIDEO",
            numHands: 2,
          });

        if (cancelled) {
          createdFaceLandmarker.close();
          createdHandLandmarker.close();
          return;
        }

        landmarkerRef.current = createdFaceLandmarker;
        handLandmarker.current = createdHandLandmarker;

        setLoading(false);
      } catch (err) {
        createdFaceLandmarker?.close();
        createdHandLandmarker?.close();

        if (!cancelled) {
          setError("Could not initialize face and hand detection.");
          setLoading(false);
        }
      }
    };

    initializeLandmarkers();

    return () => {
      cancelled = true;

      landmarkerRef.current?.close();
      handLandmarker.current?.close();

      landmarkerRef.current = null;
      handLandmarker.current = null;
    };
  }, []);

  // --------------------------------
  // 9. WEBCAM DETECTION LOOP
  // --------------------------------

  useEffect(() => {
    if (
      !cameraOn ||
      loading ||
      !landmarkerRef.current ||
      !handLandmarker.current
    ) {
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

      const faceLandmarker = landmarkerRef.current;
      const handDetector = handLandmarker.current;

      if (
        !video ||
        !canvas ||
        !faceLandmarker ||
        !handDetector ||
        video.readyState < 2
      ) {
        animationRef.current =
          requestAnimationFrame(detectFace);
        return;
      }

      // Match canvas dimensions with video
      if (
        canvas.width !== video.videoWidth ||
        canvas.height !== video.videoHeight
      ) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const ctx = canvas.getContext("2d");

      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const now = performance.now();

      // --------------------------------
      // 10. DETECT FACE
      // --------------------------------

      const results = faceLandmarker.detectForVideo(
        video,
        now
      );

      // --------------------------------
      // 11. DETECT HANDS
      // --------------------------------

      const handResults = handDetector.detectForVideo(
        video,
        now
      );

      const hands = handResults?.landmarks ?? [];

      // Draw hand skeletons
      for (const landmarks of hands) {
        for (const connection of HandLandmarker.HAND_CONNECTIONS) {
          const start = landmarks[connection.start];
          const end = landmarks[connection.end];

          ctx.beginPath();

          ctx.moveTo(
            start.x * canvas.width,
            start.y * canvas.height
          );

          ctx.lineTo(
            end.x * canvas.width,
            end.y * canvas.height
          );

          ctx.strokeStyle = "lime";
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        for (const point of landmarks) {
          ctx.beginPath();

          ctx.arc(
            point.x * canvas.width,
            point.y * canvas.height,
            4,
            0,
            2 * Math.PI
          );

          ctx.fillStyle = "red";
          ctx.fill();
        }
      }

      // --------------------------------
      // 12. DETECT HAND GESTURES
      // --------------------------------

      let currentHandGesture = "none";

      // Priority 1: Referee T gesture
      currentHandGesture = detectTimeOutGesture(hands);

      // Priority 2: Heart gesture
      if (currentHandGesture === "none") {
        currentHandGesture = detectHeartGesture(hands);
      }

      // Priority 3: Cover nose gesture
      if (
        currentHandGesture === "none" &&
        results.faceLandmarks?.length > 0
      ) {
        currentHandGesture = detectCoverNoseGesture(
          hands,
          results.faceLandmarks[0]
        );
      }

      // Priority 4: Open palm gesture
      if (currentHandGesture === "none") {
        const hasOpenPalm = hands.some(
          (landmarks) =>
            detectHandGesture(landmarks) === "hand_up"
        );

        if (hasOpenPalm) {
          currentHandGesture = "hand_up";
        }
      }

      // Stabilize once per webcam frame
      const stableGesture =
        stableHandGesture.current(currentHandGesture);

      // Log only when gesture changes
      if (stableGesture !== lastHandGesture.current) {
        lastHandGesture.current = stableGesture;
      }

      // --------------------------------
      // 13. DETECT FACIAL EXPRESSION
      // --------------------------------

      let stableExpression = "neutral";

      if (results.faceBlendshapes?.length > 0) {
        const categories =
          results.faceBlendshapes[0].categories;

        const expression = detectExpression(categories);

        stableExpression =
          stableDetector.current(expression);
      }

      // --------------------------------
      // 14. DRAW MEME OVER FACE
      // --------------------------------

      if (results.faceLandmarks?.length > 0) {
        const landmarks = results.faceLandmarks[0];

        const xs = landmarks.map(
          (point) => point.x * canvas.width
        );

        const ys = landmarks.map(
          (point) => point.y * canvas.height
        );

        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);

        const faceBox = {
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        };

        // Hand gesture memes get priority
        const activeMemeName =
          stableGesture !== "none"
            ? stableGesture
            : stableExpression;

        const activeMeme =
          memeImagesRef.current[activeMemeName];

        if (activeMeme) {
          ctx.drawImage(
            activeMeme,
            faceBox.x,
            faceBox.y,
            faceBox.width,
            faceBox.height
          );
        }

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

      // --------------------------------
      // 15. CONTINUE DETECTION
      // --------------------------------

      animationRef.current =
        requestAnimationFrame(detectFace);
    };

    detectFace();

    return () => {
      active = false;

      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [cameraOn, loading, videoRef, canvasRef]);

  // --------------------------------
  // 16. STATUS DISPLAY
  // --------------------------------

  return (
    <div className="face-status">
      {loading && <p>Loading face detection...</p>}

      {error && <p>{error}</p>}

      {!loading && !error && (
        <p>
          {faceDetected
            ? "Face detected"
            : "No face detected"}
        </p>
      )}
    </div>
  );
}

export default FaceTracker;
