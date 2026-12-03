
import FaceTracker from './FaceTracker.jsx'
import { useRef, useState } from 'react'

function Webcam() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [cameraOn, setCameraOn] = useState(false)
  const [error, setError] = useState('')

  const startCamera = async () => {
    try {
      setError('')

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      })

      videoRef.current.srcObject = stream
      await videoRef.current.play()

      setCameraOn(true)
    } catch (err) {
      console.error('Camera error:', err)
      setError('Unable to access camera. Please check permissions.')
    }
  }

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject

    stream?.getTracks().forEach(track => track.stop())

    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    setCameraOn(false)
  }

  return (
    <div>
      <div className="webcam-container">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
        />

        <canvas ref={canvasRef} className="face-canvas" />

       <FaceTracker
  videoRef={videoRef}
  canvasRef={canvasRef}
  cameraOn={cameraOn}
/>
      </div>

      <button onClick={startCamera} disabled={cameraOn}>
        Start Camera
      </button>

      <button onClick={stopCamera} disabled={!cameraOn}>
        Stop Camera
      </button>

      {error && <p>{error}</p>}
    </div>
  )
}

export default Webcam
