import { useState } from 'react'
import { PlayCircle } from 'lucide-react'
import { Button, Modal } from './ui'

/** The recorded 2-minute app tour, served from public/tour. */
export const TOUR_VIDEO_SRC = `${import.meta.env.BASE_URL}tour/studypilot-tour.mp4`

/**
 * "Watch the tour" button plus the pop-up player, for students who are new to StudyPilot.
 * The video has subtitles burned in, so it works with the sound off.
 */
export function TourVideoButton({ label = 'Watch the 2-min tour', size = 'sm' }: { label?: string; size?: 'sm' | 'md' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size={size} variant="secondary" onClick={() => setOpen(true)}>
        <PlayCircle size={14} /> {label}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="lg"
        title="StudyPilot tour"
        description="A 2-minute walk through the student, teacher and parent views. Subtitles are on the video. All people and data shown are fictional."
      >
        {open ? (
          <video
            src={TOUR_VIDEO_SRC}
            controls
            autoPlay
            playsInline
            preload="metadata"
            className="w-full rounded-xl"
            style={{ background: '#000', aspectRatio: '16 / 10' }}
            aria-label="StudyPilot tour video with subtitles"
          >
            Your browser can’t play this video.
          </video>
        ) : null}
      </Modal>
    </>
  )
}
