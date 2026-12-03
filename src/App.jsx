import { useState } from 'react'
import './App.css'
import Webcam from './components/Webcam.jsx'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div className="app">
      <h1>MemeCam</h1>
      <p>Your expressions. Your memes. No words needed.</p>

      <Webcam />
    </div>
  )
}

export default App
