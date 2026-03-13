import { useRef, useEffect, useCallback } from 'react'
import Hls from 'hls.js'

type Props = {
  type: 'cloudflare' | 'youtube'
  src: string
  poster?: string
  onTimeUpdate?: (currentTime: number) => void
  onEnded?: () => void
  onDurationChange?: (duration: number) => void
  startPosition?: number
}

export function VideoPlayer({
  type,
  src,
  poster,
  onTimeUpdate,
  onEnded,
  onDurationChange,
  startPosition = 0
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)

  const handleTimeUpdate = useCallback(() => {
    const v = videoRef.current
    if (v && onTimeUpdate) onTimeUpdate(Math.floor(v.currentTime))
  }, [onTimeUpdate])

  const handleLoadedMetadata = useCallback(() => {
    const v = videoRef.current
    if (v && !isNaN(v.duration) && onDurationChange) onDurationChange(Math.floor(v.duration))
  }, [onDurationChange])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !src) return

    if (type === 'cloudflare') {
      if (Hls.isSupported()) {
        const hls = new Hls()
        hls.loadSource(src)
        hls.attachMedia(video)
        return () => hls.destroy()
      }
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src
      }
    } else if (type === 'youtube') return
  }, [type, src])

  useEffect(() => {
    const v = videoRef.current
    if (v && startPosition > 0) v.currentTime = startPosition
  }, [startPosition])

  useEffect(() => {
    const v = videoRef.current
    const onEnd = () => onEnded?.()
    v?.addEventListener('ended', onEnd)
    return () => v?.removeEventListener('ended', onEnd)
  }, [onEnded])

  if (type === 'youtube') return null

  return (
    <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden">
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        controls
        playsInline
        poster={poster}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
      >
        <source src={src} type="application/x-mpegURL" />
      </video>
    </div>
  )
}
