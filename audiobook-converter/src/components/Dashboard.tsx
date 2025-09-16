'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { Database } from '@/types/database'
import { Header } from '@/components/Header'
import { FileUpload } from '@/components/FileUpload'
import { AudiobookLibrary } from '@/components/AudiobookLibrary'
import { AudioPlayer } from '@/components/AudioPlayer'

type Audiobook = Database['public']['Tables']['audiobooks']['Row']

export function Dashboard() {
  const { profile, refreshProfile } = useAuth()
  const [audiobooks, setAudiobooks] = useState<Audiobook[]>([])
  const [currentAudiobook, setCurrentAudiobook] = useState<Audiobook | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchAudiobooks = async () => {
    const { data, error } = await supabase
      .from('audiobooks')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching audiobooks:', error)
    } else {
      setAudiobooks(data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchAudiobooks()
  }, [])

  const handleAudiobookCreated = () => {
    fetchAudiobooks()
    refreshProfile()
  }

  const handleAudiobookDeleted = () => {
    fetchAudiobooks()
    refreshProfile()
    if (currentAudiobook) {
      setCurrentAudiobook(null)
    }
  }

  const canUpload = profile && profile.slots_used < profile.max_slots

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Your Audiobook Library
          </h1>
          <p className="text-gray-600">
            Convert documents to audiobooks and listen to them anywhere
          </p>
        </div>

        {profile && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Storage Usage
                </h2>
                <p className="text-sm text-gray-600">
                  {profile.slots_used} of {profile.max_slots} slots used
                </p>
              </div>
              <div className="flex-1 max-w-xs mx-8">
                <div className="bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-indigo-600 h-2 rounded-full"
                    style={{
                      width: `${(profile.slots_used / profile.max_slots) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">
                  Plan: <span className="font-medium capitalize">{profile.plan_type}</span>
                </p>
                {profile.plan_type === 'free' && (
                  <p className="text-xs text-gray-500">
                    Deletes: {profile.deletes_used_this_month}/{profile.max_deletes_per_month} this month
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {canUpload && (
              <div className="mb-8">
                <FileUpload onUploadComplete={handleAudiobookCreated} />
              </div>
            )}
            
            {!canUpload && profile && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8">
                <h3 className="text-lg font-medium text-yellow-800 mb-2">
                  Storage Full
                </h3>
                <p className="text-yellow-700">
                  You&apos;ve used all {profile.max_slots} slots. 
                  {profile.plan_type === 'free' && profile.deletes_used_this_month < profile.max_deletes_per_month
                    ? ' Delete an audiobook to free up space, or upgrade your plan.'
                    : ' Upgrade your plan to get more storage slots.'
                  }
                </p>
              </div>
            )}

            <AudiobookLibrary
              audiobooks={audiobooks}
              loading={loading}
              onPlay={setCurrentAudiobook}
              onDelete={handleAudiobookDeleted}
            />
          </div>

          <div className="lg:col-span-1">
            {currentAudiobook && (
              <div className="sticky top-8">
                <AudioPlayer
                  audiobook={currentAudiobook}
                  onPositionUpdate={(position) => {
                    setCurrentAudiobook(prev => 
                      prev ? { ...prev, last_position: position } : null
                    )
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}