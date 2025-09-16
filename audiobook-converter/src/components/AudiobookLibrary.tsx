'use client'

import { useState } from 'react'
import { Play, Trash2, Clock, FileText, Calendar, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { formatDuration } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { Database } from '@/types/database'

type Audiobook = Database['public']['Tables']['audiobooks']['Row']

interface AudiobookLibraryProps {
  audiobooks: Audiobook[]
  loading: boolean
  onPlay: (audiobook: Audiobook) => void
  onDelete: () => void
}

export function AudiobookLibrary({ 
  audiobooks, 
  loading, 
  onPlay, 
  onDelete 
}: AudiobookLibraryProps) {
  const { profile } = useAuth()
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleDelete = async (audiobook: Audiobook) => {
    if (!profile) return

    // Check if user can delete
    if (profile.plan_type === 'free') {
      if (profile.deletes_used_this_month >= profile.max_deletes_per_month) {
        alert('You have reached your monthly delete limit. Upgrade your plan to delete more audiobooks.')
        return
      }
    }

    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${audiobook.title}"? This action cannot be undone.`
    )
    
    if (!confirmDelete) return

    setDeletingId(audiobook.id)

    try {
      // Delete audio file from storage
      if (audiobook.audio_url) {
        const audioFileName = `${audiobook.user_id}/${audiobook.id}.mp3`
        await supabase.storage
          .from('audiobooks')
          .remove([audioFileName])
      }

      // Delete audiobook record
      const { error } = await supabase
        .from('audiobooks')
        .delete()
        .eq('id', audiobook.id)

      if (error) throw error

      // Update user's delete count if on free plan
      if (profile.plan_type === 'free') {
        await supabase
          .from('profiles')
          .update({
            deletes_used_this_month: profile.deletes_used_this_month + 1
          })
          .eq('id', profile.id)
      }

      onDelete()
    } catch (error) {
      console.error('Error deleting audiobook:', error)
      alert('Failed to delete audiobook. Please try again.')
    } finally {
      setDeletingId(null)
    }
  }

  const canDelete = (): boolean => {
    if (!profile) return false
    if (profile.plan_type !== 'free') return true
    return profile.deletes_used_this_month < profile.max_deletes_per_month
  }

  const getFileTypeIcon = () => {
    return <FileText className="h-5 w-5 text-gray-400" />
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 text-indigo-600 animate-spin" />
        </div>
      </div>
    )
  }

  if (audiobooks.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-12">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            No audiobooks yet
          </h3>
          <p className="text-gray-600">
            Upload your first document to get started
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">
          Your Audiobooks ({audiobooks.length})
        </h2>
      </div>
      
      <div className="divide-y divide-gray-200">
        {audiobooks.map((audiobook) => (
          <div key={audiobook.id} className="p-6 hover:bg-gray-50">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-4 flex-1">
                <div className="flex-shrink-0 mt-1">
                  {getFileTypeIcon()}
                </div>
                
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-medium text-gray-900 truncate">
                    {audiobook.title}
                  </h3>
                  <p className="text-sm text-gray-600 truncate">
                    {audiobook.original_filename}
                  </p>
                  
                  <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                    <span className="flex items-center">
                      <Calendar className="h-3 w-3 mr-1" />
                      {new Date(audiobook.created_at).toLocaleDateString()}
                    </span>
                    {audiobook.duration > 0 && (
                      <span className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        {formatDuration(audiobook.duration)}
                      </span>
                    )}
                    <span className="capitalize">
                      {audiobook.language === 'en' ? 'English' : audiobook.language}
                    </span>
                  </div>

                  {audiobook.last_position > 0 && (
                    <div className="mt-2">
                      <div className="flex items-center text-xs text-gray-500">
                        <span>Progress: {formatDuration(audiobook.last_position)}</span>
                        <div className="ml-2 flex-1 max-w-32">
                          <div className="bg-gray-200 rounded-full h-1">
                            <div
                              className="bg-indigo-600 h-1 rounded-full"
                              style={{
                                width: `${(audiobook.last_position / audiobook.duration) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {audiobook.is_processing && (
                    <div className="mt-2 flex items-center text-sm text-indigo-600">
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </div>
                  )}

                  {audiobook.processing_error && (
                    <div className="mt-2 text-sm text-red-600">
                      Error: {audiobook.processing_error}
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex items-center space-x-2 ml-4">
                {audiobook.audio_url && !audiobook.is_processing && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onPlay(audiobook)}
                    className="flex items-center"
                  >
                    <Play className="h-4 w-4 mr-1" />
                    Play
                  </Button>
                )}
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(audiobook)}
                  disabled={!canDelete() || deletingId === audiobook.id}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  {deletingId === audiobook.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}