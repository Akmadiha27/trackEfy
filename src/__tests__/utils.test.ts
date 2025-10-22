import { describe, it, expect } from 'vitest'

// Simple test for utility functions
import { calculateVotePercentages, formatDate, parseTags } from '../src/lib/utils'

describe('Utility Functions', () => {
  it('should calculate vote percentages correctly', () => {
    const votes = { upvote: 10, downvote: 5, maybe: 5 }
    const percentages = calculateVotePercentages(votes)
    
    expect(percentages.upvote).toBe(50)
    expect(percentages.downvote).toBe(25)
    expect(percentages.maybe).toBe(25)
  })

  it('should handle zero votes', () => {
    const votes = { upvote: 0, downvote: 0, maybe: 0 }
    const percentages = calculateVotePercentages(votes)
    
    expect(percentages.upvote).toBe(0)
    expect(percentages.downvote).toBe(0)
    expect(percentages.maybe).toBe(0)
  })

  it('should parse tags correctly', () => {
    const tagString = 'technology, innovation, startup'
    const tags = parseTags(tagString)
    
    expect(tags).toEqual(['technology', 'innovation', 'startup'])
  })

  it('should handle empty tag string', () => {
    const tags = parseTags('')
    expect(tags).toEqual([])
  })

  it('should format date correctly', () => {
    const date = '2024-01-15T10:30:00Z'
    const formatted = formatDate(date)
    
    expect(formatted).toContain('January')
    expect(formatted).toContain('2024')
  })
})
