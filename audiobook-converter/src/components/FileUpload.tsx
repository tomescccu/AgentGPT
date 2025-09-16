'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileText, Loader2 } from 'lucide-react'
import { extractTextFromFile } from '@/lib/textExtraction'
import { convertToAudiobook } from '@/lib/audioConversion'

interface FileUploadProps {
  onUploadComplete: () => void
}

export function FileUpload({ onUploadComplete }: FileUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState('')
  const [selectedLanguage, setSelectedLanguage] = useState('en')

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'ru', name: 'Russian' },
    { code: 'ja', name: 'Japanese' },
    { code: 'ko', name: 'Korean' },
    { code: 'zh', name: 'Chinese' },
  ]

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return

    setUploading(true)
    setProgress('Extracting text from file...')

    try {
      // Extract text from the uploaded file
      const text = await extractTextFromFile(file)
      
      if (!text || text.trim().length === 0) {
        throw new Error('No text could be extracted from the file')
      }

      setProgress('Converting text to audiobook...')

      // Convert text to audiobook
      await convertToAudiobook({
        text,
        title: file.name.replace(/\.[^/.]+$/, ''),
        originalFilename: file.name,
        fileType: getFileType(file.name),
        language: selectedLanguage,
      })

      setProgress('Upload complete!')
      onUploadComplete()
    } catch (error) {
      console.error('Upload error:', error)
      setProgress(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setUploading(false)
      setTimeout(() => setProgress(''), 3000)
    }
  }, [selectedLanguage, onUploadComplete])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'application/epub+zip': ['.epub'],
    },
    maxFiles: 1,
    disabled: uploading,
  })

  const getFileType = (filename: string): 'pdf' | 'docx' | 'txt' | 'epub' => {
    const extension = filename.toLowerCase().split('.').pop()
    switch (extension) {
      case 'pdf': return 'pdf'
      case 'docx': return 'docx'
      case 'txt': return 'txt'
      case 'epub': return 'epub'
      default: return 'txt'
    }
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">
        Upload Document
      </h2>
      
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Output Language
        </label>
        <select
          value={selectedLanguage}
          onChange={(e) => setSelectedLanguage(e.target.value)}
          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
          disabled={uploading}
        >
          {languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.name}
            </option>
          ))}
        </select>
      </div>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragActive
            ? 'border-indigo-500 bg-indigo-50'
            : uploading
            ? 'border-gray-200 bg-gray-50'
            : 'border-gray-300 hover:border-indigo-400 hover:bg-gray-50'
        }`}
      >
        <input {...getInputProps()} />
        
        {uploading ? (
          <div className="flex flex-col items-center">
            <Loader2 className="h-12 w-12 text-indigo-600 animate-spin mb-4" />
            <p className="text-lg font-medium text-gray-900 mb-2">
              Processing...
            </p>
            <p className="text-sm text-gray-600">{progress}</p>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <Upload className="h-12 w-12 text-gray-400 mb-4" />
            <p className="text-lg font-medium text-gray-900 mb-2">
              {isDragActive ? 'Drop your file here' : 'Upload a document'}
            </p>
            <p className="text-sm text-gray-600 mb-4">
              Drag and drop or click to select
            </p>
            <div className="flex items-center space-x-4 text-xs text-gray-500">
              <span className="flex items-center">
                <FileText className="h-4 w-4 mr-1" />
                PDF
              </span>
              <span className="flex items-center">
                <FileText className="h-4 w-4 mr-1" />
                DOCX
              </span>
              <span className="flex items-center">
                <FileText className="h-4 w-4 mr-1" />
                TXT
              </span>
              <span className="flex items-center">
                <FileText className="h-4 w-4 mr-1" />
                EPUB
              </span>
            </div>
          </div>
        )}
      </div>

      {progress && !uploading && (
        <div className={`mt-4 p-3 rounded ${
          progress.startsWith('Error') 
            ? 'bg-red-50 text-red-700' 
            : 'bg-green-50 text-green-700'
        }`}>
          {progress}
        </div>
      )}
    </div>
  )
}