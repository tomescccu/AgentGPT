'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Play, Pause, SkipBack, SkipForward, Volume2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { formatDuration } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { Database } from '@/types/database'

type Audiobook = Database['public']['Tables']['audiobooks']['Row']

interface AudioPlayerProps {
  audiobook: Audiobook
  onPositionUpdate: (position: number) => void
}

export function AudioPlayer({ audiobook, onPositionUpdate }: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(audiobook.last_position || 0)
  const [duration, setDuration] = useState(audiobook.duration || 0)
  const [volume, setVolume] = useState(1)
  const [loading, setLoading] = useState(false)
  
  const audioRef = useRef<HTMLAudioElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const lastUpdateTime = useRef<number>(0)

  const updatePlaybackPosition = useCallback(async (position: number) => {
    const { error } = await supabase
      .from('audiobooks')
      .update({ last_position: position })
      .eq('id', audiobook.id)
    
    if (error) {
      console.error('Error updating playback position:', error)
    }
    
    onPositionUpdate(position)
  }, [audiobook.id, onPositionUpdate])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleLoadedMetadata = () => {
      setDuration(audio.duration)
      audio.currentTime = audiobook.last_position || 0
      setCurrentTime(audio.currentTime)
    }

    const handleTimeUpdate = () => {
      const now = Date.now()
      setCurrentTime(audio.currentTime)
      
      // Update position in database every 10 seconds
      if (now - lastUpdateTime.current > 10000) {
        updatePlaybackPosition(Math.floor(audio.currentTime))
        lastUpdateTime.current = now
      }
    }

    const handleEnded = () => {
      setIsPlaying(false)
      updatePlaybackPosition(0)
    }

    const handleCanPlay = () => {
      setLoading(false)
    }

    const handleWaiting = () => {
      setLoading(true)
    }

    audio.addEventListener('loadedmetadata', handleLoadedMetadata)
    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('canplay', handleCanPlay)
    audio.addEventListener('waiting', handleWaiting)

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata)
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('canplay', handleCanPlay)
      audio.removeEventListener('waiting', handleWaiting)
    }
  }, [audiobook.id, audiobook.last_position, updatePlaybackPosition])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    audio.volume = volume
  }, [volume])

  const togglePlayPause = () => {
    const audio = audioRef.current
    if (!audio) return

    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
    } else {
      audio.play()
      setIsPlaying(true)
    }
  }

  const skipBackward = () => {
    const audio = audioRef.current
    if (!audio) return

    audio.currentTime = Math.max(0, audio.currentTime - 15)
  }

  const skipForward = () => {
    const audio = audioRef.current
    if (!audio) return

    audio.currentTime = Math.min(duration, audio.currentTime + 15)
  }

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current
    const progressBar = progressRef.current
    if (!audio || !progressBar) return

    const rect = progressBar.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const newTime = (clickX / rect.width) * duration
    
    audio.currentTime = newTime
    setCurrentTime(newTime)
  }

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0

  if (!audiobook.audio_url) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-8">
          <p className="text-gray-500">
            {audiobook.is_processing ? 'Processing audiobook...' : 'Audio not available'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <audio ref={audioRef} src={audiobook.audio_url} preload="metadata" />
      
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          {audiobook.title}
        </h3>
        <p className="text-sm text-gray-600">
          {audiobook.original_filename}
        </p>
      </div>

      {/* Progress Bar */}
      <div className="mb-4">
        <div
          ref={progressRef}
          className="w-full h-2 bg-gray-200 rounded-full cursor-pointer"
          onClick={handleProgressClick}
        >
          <div
            className="h-full bg-indigo-600 rounded-full transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>{formatDuration(Math.floor(currentTime))}</span>
          <span>{formatDuration(Math.floor(duration))}</span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center space-x-4 mb-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={skipBackward}
          className="p-2"
        >
          <SkipBack className="h-5 w-5" />
        </Button>
        
        <Button
          onClick={togglePlayPause}
          disabled={loading}
          className="p-3 rounded-full"
        >
          {loading ? (
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white" />
          ) : isPlaying ? (
            <Pause className="h-6 w-6" />
          ) : (
            <Play className="h-6 w-6" />
          )}
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={skipForward}
          className="p-2"
        >
          <SkipForward className="h-5 w-5" />
        </Button>
      </div>

      {/* Volume Control */}
      <div className="flex items-center space-x-2">
        <Volume2 className="h-4 w-4 text-gray-500" />
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
        />
      </div>
    </div>
  )
}