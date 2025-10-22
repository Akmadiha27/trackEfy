import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { IdeaWithDetails } from '../types'
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from './ui'
import { formatRelativeTime, getStatusColor, calculateVotePercentages } from '../lib/utils'
import { Search, Filter, TrendingUp, Clock, Users } from 'lucide-react'

export function PublicFeed() {
  const [ideas, setIdeas] = useState<IdeaWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState<'recent' | 'upvotes'>('recent')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  useEffect(() => {
    fetchIdeas()
  }, [sortBy, filterStatus])

  const fetchIdeas = async () => {
    try {
      setLoading(true)
      
      let query = supabase
        .from('ideas')
        .select(`
          *,
          uploader:users(*),
          mcqs(*),
          feedback(*),
          votes(*)
        `)
        .eq('status', 'submitted')

      if (filterStatus !== 'all') {
        query = query.eq('status', filterStatus)
      }

      if (sortBy === 'recent') {
        query = query.order('created_at', { ascending: false })
      } else {
        query = query.order('created_at', { ascending: false })
      }

      const { data, error } = await supabase.rpc('get_ideas_with_vote_counts')

      if (error) {
        console.error('Error fetching ideas:', error)
        return
      }

      // Calculate vote counts for each idea
      const ideasWithVotes = data.map((idea: any) => ({
        ...idea,
        vote_counts: calculateVotePercentages({
          upvote: idea.upvote_count || 0,
          downvote: idea.downvote_count || 0,
          maybe: idea.maybe_count || 0
        })
      }))

      if (sortBy === 'upvotes') {
        ideasWithVotes.sort((a: any, b: any) => 
          (b.upvote_count || 0) - (a.upvote_count || 0)
        )
      }

      setIdeas(ideasWithVotes)
    } catch (error) {
      console.error('Error fetching ideas:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredIdeas = ideas.filter(idea =>
    idea.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    idea.tagline.toLowerCase().includes(searchTerm.toLowerCase()) ||
    idea.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="animate-pulse space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow p-6">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Idea Validation Portal
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Adventure Park Incubation Center - Massive Tank, Hyderabad
              </p>
            </div>
            <div className="mt-4 sm:mt-0">
              <Link to="/upload">
                <Button>Submit New Idea</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search and Filters */}
        <div className="mb-8 space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search ideas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'recent' | 'upvotes')}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="recent">Most Recent</option>
                <option value="upvotes">Most Upvoted</option>
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="submitted">Submitted</option>
                <option value="incubate">Incubating</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* Ideas Grid */}
        <div className="space-y-6">
          {filteredIdeas.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <p className="text-gray-500 text-lg">No ideas found</p>
                <p className="text-gray-400 mt-2">
                  {searchTerm ? 'Try adjusting your search terms' : 'Be the first to submit an idea!'}
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredIdeas.map((idea) => (
              <Card key={idea.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-xl mb-2">
                        <Link 
                          to={`/idea/${idea.id}`}
                          className="hover:text-blue-600 transition-colors"
                        >
                          {idea.title}
                        </Link>
                      </CardTitle>
                      <p className="text-gray-600 mb-3">{idea.tagline}</p>
                      <div className="flex flex-wrap gap-2 mb-3">
                        {idea.tags.map((tag, index) => (
                          <Badge key={index} variant="secondary">
                            {tag}
                          </Badge>
                        ))}
                        <Badge variant="default">{idea.market_industry}</Badge>
                      </div>
                    </div>
                    <Badge className={getStatusColor(idea.status)}>
                      {idea.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-6 text-sm text-gray-500">
                      <div className="flex items-center">
                        <Users className="w-4 h-4 mr-1" />
                        {idea.votes?.length || 0} votes
                      </div>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        {formatRelativeTime(idea.created_at)}
                      </div>
                      <div className="flex items-center">
                        <TrendingUp className="w-4 h-4 mr-1" />
                        {idea.vote_counts.upvote}% upvoted
                      </div>
                    </div>
                    <Link to={`/idea/${idea.id}`}>
                      <Button variant="outline" size="sm">
                        View Details
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
