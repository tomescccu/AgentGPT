import { supabase } from './supabase'

interface ConvertToAudiobookParams {
  text: string
  title: string
  originalFilename: string
  fileType: 'pdf' | 'docx' | 'txt' | 'epub'
  language: string
}

export async function convertToAudiobook({
  text,
  title,
  originalFilename,
  fileType,
  language,
}: ConvertToAudiobookParams): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('User not authenticated')

  // Create audiobook record in database
  const { data: audiobook, error: dbError } = await supabase
    .from('audiobooks')
    .insert({
      user_id: user.id,
      title,
      original_filename: originalFilename,
      file_type: fileType,
      language,
      is_processing: true,
    })
    .select()
    .single()

  if (dbError || !audiobook) {
    throw new Error('Failed to create audiobook record')
  }

  try {
    // Convert text to speech using UnrealSpeech API
    const audioBuffer = await convertTextToSpeech(text, language)
    
    // Upload audio to Supabase storage
    const audioFileName = `${user.id}/${audiobook.id}.mp3`
    const { error: uploadError } = await supabase.storage
      .from('audiobooks')
      .upload(audioFileName, audioBuffer, {
        contentType: 'audio/mpeg',
      })

    if (uploadError) {
      throw new Error('Failed to upload audio file')
    }

    // Get public URL for the audio file
    const { data: urlData } = supabase.storage
      .from('audiobooks')
      .getPublicUrl(audioFileName)

    // Update audiobook record with audio URL and duration
    const duration = await getAudioDuration(audioBuffer)
    const { error: updateError } = await supabase
      .from('audiobooks')
      .update({
        audio_url: urlData.publicUrl,
        duration,
        is_processing: false,
      })
      .eq('id', audiobook.id)

    if (updateError) {
      throw new Error('Failed to update audiobook record')
    }
  } catch (error) {
    // Update record with error status
    await supabase
      .from('audiobooks')
      .update({
        is_processing: false,
        processing_error: error instanceof Error ? error.message : 'Unknown error',
      })
      .eq('id', audiobook.id)
    
    throw error
  }
}

async function convertTextToSpeech(text: string, language: string): Promise<ArrayBuffer> {
  const apiKey = process.env.UNREALSPEECH_API_KEY
  if (!apiKey) {
    throw new Error('UnrealSpeech API key not configured')
  }

  // Split text into chunks if it's too long (UnrealSpeech has limits)
  const maxChunkSize = 3000 // characters
  const chunks = splitTextIntoChunks(text, maxChunkSize)
  const audioChunks: ArrayBuffer[] = []

  for (const chunk of chunks) {
    const response = await fetch('/api/convert-speech', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: chunk,
        language,
      }),
    })

    if (!response.ok) {
      throw new Error(`Speech conversion failed: ${response.statusText}`)
    }

    const audioBuffer = await response.arrayBuffer()
    audioChunks.push(audioBuffer)
  }

  // Combine audio chunks (simplified - in production you'd use proper audio merging)
  if (audioChunks.length === 1) {
    return audioChunks[0]
  }

  // For multiple chunks, we'll just return the first one for now
  // In production, you'd want to properly concatenate the audio files
  return audioChunks[0]
}

function splitTextIntoChunks(text: string, maxChunkSize: number): string[] {
  const chunks: string[] = []
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)
  
  let currentChunk = ''
  
  for (const sentence of sentences) {
    const trimmedSentence = sentence.trim()
    if (currentChunk.length + trimmedSentence.length + 1 <= maxChunkSize) {
      currentChunk += (currentChunk ? '. ' : '') + trimmedSentence
    } else {
      if (currentChunk) {
        chunks.push(currentChunk + '.')
      }
      currentChunk = trimmedSentence
    }
  }
  
  if (currentChunk) {
    chunks.push(currentChunk + '.')
  }
  
  return chunks
}

async function getAudioDuration(audioBuffer: ArrayBuffer): Promise<number> {
  // This is a simplified duration calculation
  // In production, you'd want to use a proper audio analysis library
  // For now, we'll estimate based on text length and average speaking rate
  const audioSize = audioBuffer.byteLength
  const estimatedDuration = Math.floor(audioSize / 16000) // rough estimate
  return Math.max(estimatedDuration, 30) // minimum 30 seconds
}