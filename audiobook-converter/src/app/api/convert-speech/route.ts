import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { text, language } = await request.json()

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Text is required and must be a string' },
        { status: 400 }
      )
    }

    const apiKey = process.env.UNREALSPEECH_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'UnrealSpeech API key not configured' },
        { status: 500 }
      )
    }

    // Map language codes to UnrealSpeech voice IDs
    const voiceMap: Record<string, string> = {
      'en': 'Scarlett', // English
      'es': 'Diego', // Spanish
      'fr': 'Amelie', // French
      'de': 'Klaus', // German
      'it': 'Isabella', // Italian
      'pt': 'Camila', // Portuguese
      'ru': 'Natasha', // Russian
      'ja': 'Akira', // Japanese
      'ko': 'Minho', // Korean
      'zh': 'Wei', // Chinese
    }

    const voiceId = voiceMap[language] || 'Scarlett'

    // Call UnrealSpeech API
    const response = await fetch('https://api.v6.unrealspeech.com/stream', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        Text: text,
        VoiceId: voiceId,
        Bitrate: '192k',
        Speed: '0',
        Pitch: '1',
        Codec: 'libmp3lame',
        Temperature: 0.25,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('UnrealSpeech API error:', errorText)
      return NextResponse.json(
        { error: 'Speech conversion failed' },
        { status: 500 }
      )
    }

    const audioBuffer = await response.arrayBuffer()
    
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audioBuffer.byteLength.toString(),
      },
    })
  } catch (error) {
    console.error('Speech conversion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}