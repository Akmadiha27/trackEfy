import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(date))
}

export function formatRelativeTime(date: string | Date) {
  const now = new Date()
  const target = new Date(date)
  const diffInSeconds = Math.floor((now.getTime() - target.getTime()) / 1000)

  if (diffInSeconds < 60) return 'Just now'
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`
  
  return formatDate(date)
}

export function truncateText(text: string, maxLength: number) {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}

export function generateSlug(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

export function calculateVotePercentages(votes: { upvote: number; downvote: number; maybe: number }) {
  const total = votes.upvote + votes.downvote + votes.maybe
  if (total === 0) return { upvote: 0, downvote: 0, maybe: 0 }
  
  return {
    upvote: Math.round((votes.upvote / total) * 100),
    downvote: Math.round((votes.downvote / total) * 100),
    maybe: Math.round((votes.maybe / total) * 100)
  }
}

export function getVoteTypeColor(voteType: 'upvote' | 'downvote' | 'maybe') {
  switch (voteType) {
    case 'upvote':
      return 'text-green-600 bg-green-50 border-green-200'
    case 'downvote':
      return 'text-red-600 bg-red-50 border-red-200'
    case 'maybe':
      return 'text-yellow-600 bg-yellow-50 border-yellow-200'
    default:
      return 'text-gray-600 bg-gray-50 border-gray-200'
  }
}

export function getStatusColor(status: 'draft' | 'submitted' | 'incubate' | 'rejected' | 'archived') {
  switch (status) {
    case 'draft':
      return 'text-gray-600 bg-gray-50 border-gray-200'
    case 'submitted':
      return 'text-blue-600 bg-blue-50 border-blue-200'
    case 'incubate':
      return 'text-green-600 bg-green-50 border-green-200'
    case 'rejected':
      return 'text-red-600 bg-red-50 border-red-200'
    case 'archived':
      return 'text-purple-600 bg-purple-50 border-purple-200'
    default:
      return 'text-gray-600 bg-gray-50 border-gray-200'
  }
}

export function validateEmail(email: string) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function validatePhone(phone: string) {
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
  return phoneRegex.test(phone.replace(/\s/g, ''))
}

export function parseTags(tagString: string): string[] {
  return tagString
    .split(',')
    .map(tag => tag.trim())
    .filter(tag => tag.length > 0)
}

export function formatTags(tags: string[]): string {
  return tags.join(', ')
}

export function downloadCSV(data: any[], filename: string) {
  const csvContent = [
    Object.keys(data[0]).join(','),
    ...data.map(row => Object.values(row).join(','))
  ].join('\n')
  
  const blob = new Blob([csvContent], { type: 'text/csv' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  window.URL.revokeObjectURL(url)
}
