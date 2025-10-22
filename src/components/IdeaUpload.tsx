import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { IdeaFormData } from '../types'
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Textarea, Select } from './ui'
import { Upload, X, ArrowLeft } from 'lucide-react'
import { parseTags } from '../lib/utils'

const MARKET_INDUSTRIES = [
  'Adventure Tourism',
  'Virtual Reality',
  'Safety & Security',
  'Food & Retail',
  'Entertainment',
  'Technology',
  'Education',
  'Healthcare',
  'Finance',
  'Other'
]

export function IdeaUpload() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [formData, setFormData] = useState<IdeaFormData>({
    title: '',
    tagline: '',
    description: '',
    tags: [],
    market_industry: '',
    media_files: []
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [tagInput, setTagInput] = useState('')

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }))
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    setFormData(prev => ({
      ...prev,
      media_files: [...(prev.media_files || []), ...files]
    }))
  }

  const removeFile = (index: number) => {
    setFormData(prev => ({
      ...prev,
      media_files: prev.media_files?.filter((_, i) => i !== index) || []
    }))
  }

  const handleTagInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTagInput(e.target.value)
  }

  const addTags = () => {
    if (tagInput.trim()) {
      const newTags = parseTags(tagInput)
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, ...newTags.filter(tag => !prev.tags.includes(tag))]
      }))
      setTagInput('')
    }
  }

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }))
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    }

    if (!formData.tagline.trim()) {
      newErrors.tagline = 'Tagline is required'
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required'
    } else if (formData.description.length < 50) {
      newErrors.description = 'Description must be at least 50 characters'
    }

    if (!formData.market_industry) {
      newErrors.market_industry = 'Market/Industry is required'
    }

    if (formData.tags.length === 0) {
      newErrors.tags = 'At least one tag is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const uploadFiles = async (files: File[]) => {
    const uploadPromises = files.map(async (file) => {
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
      const filePath = `ideas/${fileName}`

      const { data, error } = await supabase.storage
        .from('idea-media')
        .upload(filePath, file)

      if (error) {
        throw error
      }

      const { data: urlData } = supabase.storage
        .from('idea-media')
        .getPublicUrl(filePath)

      return urlData.publicUrl
    })

    return Promise.all(uploadPromises)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm() || !user) return

    setIsSubmitting(true)

    try {
      let mediaUrls: string[] = []

      // Upload files if any
      if (formData.media_files && formData.media_files.length > 0) {
        mediaUrls = await uploadFiles(formData.media_files)
      }

      // Create idea in database
      const { data, error } = await supabase
        .from('ideas')
        .insert({
          title: formData.title,
          tagline: formData.tagline,
          description: formData.description,
          tags: formData.tags,
          market_industry: formData.market_industry,
          uploader_id: user.id,
          media_urls: mediaUrls,
          status: 'submitted'
        })
        .select()
        .single()

      if (error) {
        throw error
      }

      // Trigger MCQ generation via Edge function
      const { error: mcqError } = await supabase.functions.invoke('generate-mcqs', {
        body: {
          idea_id: data.id,
          idea_title: formData.title,
          idea_description: formData.description,
          idea_tags: formData.tags,
          market_industry: formData.market_industry
        }
      })

      if (mcqError) {
        console.error('Error generating MCQs:', mcqError)
        // Don't fail the entire submission if MCQ generation fails
      }

      navigate(`/idea/${data.id}`)
    } catch (error) {
      console.error('Error submitting idea:', error)
      setErrors({ submit: 'Failed to submit idea. Please try again.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate('/feed')}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Feed
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">Submit Your Idea</h1>
          <p className="mt-2 text-gray-600">
            Share your innovative idea with the Adventure Park Incubation Center community
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Idea Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <Input
                label="Idea Title"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                placeholder="Enter a compelling title for your idea"
                error={errors.title}
                required
              />

              <Input
                label="Tagline"
                name="tagline"
                value={formData.tagline}
                onChange={handleInputChange}
                placeholder="A short, catchy description (max 100 characters)"
                maxLength={100}
                error={errors.tagline}
                required
              />

              <Textarea
                label="Detailed Description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Describe your idea in detail. Include the problem it solves, target audience, and potential impact."
                rows={6}
                error={errors.description}
                required
              />

              <Select
                label="Market/Industry"
                name="market_industry"
                value={formData.market_industry}
                onChange={handleInputChange}
                options={MARKET_INDUSTRIES.map(industry => ({
                  value: industry,
                  label: industry
                }))}
                error={errors.market_industry}
                required
              />

              {/* Tags */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tags
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={handleTagInput}
                    placeholder="Enter tags separated by commas"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTags())}
                  />
                  <Button type="button" onClick={addTags} variant="outline">
                    Add
                  </Button>
                </div>
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="ml-1 hover:text-blue-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                {errors.tags && <p className="mt-1 text-sm text-red-600">{errors.tags}</p>}
              </div>

              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Media Files (Optional)
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                  <div className="text-center">
                    <Upload className="mx-auto h-12 w-12 text-gray-400" />
                    <div className="mt-4">
                      <label htmlFor="file-upload" className="cursor-pointer">
                        <span className="mt-2 block text-sm font-medium text-gray-900">
                          Upload images or PDFs
                        </span>
                        <input
                          id="file-upload"
                          name="file-upload"
                          type="file"
                          className="sr-only"
                          multiple
                          accept="image/*,.pdf"
                          onChange={handleFileChange}
                        />
                      </label>
                      <p className="mt-1 text-xs text-gray-500">
                        PNG, JPG, PDF up to 10MB each
                      </p>
                    </div>
                  </div>
                </div>
                
                {formData.media_files && formData.media_files.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {formData.media_files.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <span className="text-sm text-gray-700">{file.name}</span>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {errors.submit && (
                <div className="rounded-md bg-red-50 p-4">
                  <p className="text-sm text-red-800">{errors.submit}</p>
                </div>
              )}

              <div className="flex justify-end space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/feed')}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={isSubmitting}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Idea'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
