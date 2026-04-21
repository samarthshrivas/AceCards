'use client'

import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import clsx from 'clsx'

interface UploadBoxProps {
  onUpload: (data: { text: string; file?: File }) => Promise<void>
  className?: string
}

export function UploadBox({ onUpload, className }: UploadBoxProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) {
      setFile(droppedFile)
      setText('')
      setError('')
    }
  }, [])

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      setText('')
      setError('')
    }
  }, [])

  const handleSubmit = async () => {
    if (!file && !text.trim()) {
      setError('Please upload a file or paste text')
      return
    }

    setLoading(true)
    setError('')

    try {
      await onUpload({ text: text.trim(), file: file || undefined })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setLoading(false)
    }
  }

  const removeFile = () => {
    setFile(null)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx('relative overflow-hidden', className)}
    >
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-surface via-surface to-surfaceelevated rounded-2xl" />
      
      {/* Border */}
      <div className="absolute inset-0 rounded-2xl border border-border" />
      
      {/* Glow effect on drag */}
      <AnimatePresence>
        {isDragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 rounded-2xl bg-accent/5 border-2 border-dashed border-accent"
          />
        )}
      </AnimatePresence>

      <div className="relative p-8">
        {/* Header */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-text">Upload Content</h2>
          <p className="text-sm text-textsecondary mt-1">
            Drop a PDF or paste your notes
          </p>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={clsx(
            'relative rounded-xl border-2 border-dashed transition-all duration-300',
            isDragging ? 'border-accent bg-accent/5' : 'border-border',
            file ? 'border-success/50 bg-success/5' : ''
          )}
        >
          <div className="p-8 text-center">
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success/20 flex items-center justify-center">
                  <svg className="w-5 h-5 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-text">{file.name}</p>
                  <p className="text-xs text-textsecondary">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  onClick={removeFile}
                  className="ml-4 p-2 rounded-lg hover:bg-surfaceelevated transition-colors"
                >
                  <svg className="w-4 h-4 text-textsecondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ) : (
              <>
                <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-surfaceelevated flex items-center justify-center">
                  <svg className="w-6 h-6 text-textsecondary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <p className="text-sm text-text mb-2">
                  <span className="text-accent font-medium">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-textsecondary">PDF up to 10MB</p>
              </>
            )}
          </div>

          <input
            type="file"
            accept=".pdf"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={!!file}
          />
        </div>

        {/* Divider */}
        <div className="flex items-center gap-4 my-6">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-textsecondary uppercase tracking-wider">or</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Text input */}
        <div className="relative">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              if (e.target.value) setFile(null)
            }}
            placeholder="Paste your notes or text here..."
            className="w-full h-32 px-4 py-3 bg-surface rounded-xl border border-border text-sm text-text placeholder:text-textsecondary resize-none focus:outline-none focus:border-accent/50 transition-colors"
            disabled={!!file}
          />
          <span className="absolute bottom-3 right-3 text-xs text-textsecondary">
            {text.length} chars
          </span>
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-4 p-3 rounded-lg bg-error/10 border border-error/20"
            >
              <p className="text-sm text-error">{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Submit button */}
        <motion.button
          onClick={handleSubmit}
          disabled={loading || (!file && !text.trim())}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className={clsx(
            'w-full mt-6 py-4 rounded-xl font-medium transition-all duration-300',
            loading || (!file && !text.trim())
              ? 'bg-surfaceelevated text-textsecondary cursor-not-allowed'
              : 'bg-accent text-white hover:shadow-lg hover:shadow-accent/25'
          )}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Processing...
            </span>
          ) : (
            'Generate Flashcards'
          )}
        </motion.button>
      </div>
    </motion.div>
  )
}