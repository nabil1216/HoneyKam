import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './App.css'

// Nico's notes (Doc #2 pg 7): "Choose File" and "Selfie" buttons above the
// picture, "Add"/"Close" below; rename "Take Pic" to "Selfie"; and fix that
// the old Selfie button "not properly working" - handled here by surfacing
// a real error message instead of silently failing when the camera can't
// be reached (permission denied, no device, insecure context, etc).
export default function App({ currentImage }) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('idle') // idle | camera | preview
  const [previewUrl, setPreviewUrl] = useState(null)
  const [fileBlob, setFileBlob] = useState(null)
  const [cameraError, setCameraError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [uploadError, setUploadError] = useState(null)

  const fileInputRef = useRef(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }

  useEffect(() => stopCamera, [])

  function resetToIdle() {
    stopCamera()
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setFileBlob(null)
    setCameraError(null)
    setUploadError(null)
    setMode('idle')
  }

  function openModal() {
    setOpen(true)
  }

  function closeModal() {
    resetToIdle()
    setOpen(false)
  }

  function handleChooseFile() {
    fileInputRef.current?.click()
  }

  function handleFileSelected(e) {
    const file = e.target.files?.[0]
    if (!file) return
    stopCamera()
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFileBlob(file)
    setPreviewUrl(URL.createObjectURL(file))
    setCameraError(null)
    setMode('preview')
  }

  async function handleSelfie() {
    setCameraError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera not available in this browser.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      streamRef.current = stream
      setMode('camera')
      // video element mounts this render pass; attach once it exists
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      })
    } catch {
      setCameraError('Could not access the camera - check permissions and try again.')
    }
  }

  function handleCapture() {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    stopCamera()
    canvas.toBlob((blob) => {
      if (!blob) return
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setFileBlob(blob)
      setPreviewUrl(URL.createObjectURL(blob))
      setMode('preview')
    }, 'image/jpeg', 0.92)
  }

  function handleCancelCamera() {
    stopCamera()
    setMode('idle')
  }

  async function handleAdd() {
    if (!fileBlob || submitting) return
    setSubmitting(true)
    setUploadError(null)
    try {
      const formData = new FormData()
      formData.append('file', fileBlob, fileBlob.name || 'selfie.jpg')
      const res = await fetch('/Profile/UploadFiles', { method: 'POST', body: formData })
      if (res.ok) {
        window.location.reload()
        return
      }
      const msg = await res.text()
      setUploadError(res.status === 400 && msg && msg.length < 200 ? msg : 'Could not save the picture. Please try again.')
    } catch {
      setUploadError('Could not reach the server. Check your connection and try again.')
    }
    setSubmitting(false)
  }

  return (
    <>
      <button type="button" className="pp-btn pp-btn-ghost cp-open-btn" onClick={openModal}>Change My Picture</button>

      {open && createPortal(
        <div className="cp-backdrop" onClick={closeModal}>
          <div className="cp-modal" onClick={(e) => e.stopPropagation()}>
            <h5>Change My Picture</h5>

            <div className="cp-actions-top">
              <button type="button" className="cp-btn" onClick={handleChooseFile}>Choose File</button>
              <button type="button" className="cp-btn" onClick={handleSelfie}>Selfie</button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleFileSelected}
              />
            </div>

            {cameraError && <p className="cp-error">{cameraError}</p>}
            {uploadError && <p className="cp-error">{uploadError}</p>}

            <div className="cp-preview">
              {mode === 'camera' ? (
                <video ref={videoRef} autoPlay playsInline muted className="cp-video" />
              ) : (
                <img
                  src={previewUrl || currentImage}
                  alt=""
                  className="cp-preview-img"
                  onError={(e) => { e.target.onerror = null; e.target.src = '/img/logo/logo.png' }}
                />
              )}
            </div>

            {mode === 'camera' && (
              <div className="cp-actions-top">
                <button type="button" className="cp-btn cp-btn-primary" onClick={handleCapture}>Capture</button>
                <button type="button" className="cp-btn" onClick={handleCancelCamera}>Cancel</button>
              </div>
            )}

            <div className="cp-actions-bottom">
              <button type="button" className="cp-btn cp-btn-add" disabled={!fileBlob || submitting} onClick={handleAdd}>
                {submitting ? 'Adding…' : 'Add'}
              </button>
              <button type="button" className="cp-btn cp-btn-close" onClick={closeModal}>Close</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
