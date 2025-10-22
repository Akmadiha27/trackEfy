import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { IdeaWithDetails } from '../types'
import { Card, CardContent, CardHeader, CardTitle, Button, Badge } from './ui'
import { Plus, TrendingUp, Users, MessageSquare, Clock, Eye } from 'lucide-react'
import { formatRelativeTime, getStatusColor, calculateVotePercentages } from '../lib/utils'

export function Dashboard() {
  const { user, userProfile } = useAuth()
  const [myIdeas, setMyIdeas] = useState<IdeaWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalIdeas: 0,
    totalVotes: 0,
    totalFeedback: 0
  })

  useEffect(() => {
    if (user) {
      fetchMyIdeas()
      fetchStats()
    }
  }, [user])

  const fetchMyIdeas = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('ideas')
        .select(`
          *,
          uploader:users(*),
          mcqs(*),
          feedback:feedback(
            *,
            validator:users(*)
          ),
          votes(*)
        `)
        .eq('uploader_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Calculate vote counts for each idea
      const ideasWithVotes = data.map((idea: any) => ({
        ...idea,
        vote_counts: calculateVotePercentages({
          upvote: idea.votes.filter((v: any) => v.vote_type === 'upvote').length,
          downvote: idea.votes.filter((v: any) => v.vote_type === 'downvote').length,
          maybe: idea.votes.filter((v: any) => v.vote_type === 'maybe').length
        })
      }))

      setMyIdeas(ideasWithVotes)
    } catch (error) {
      console.error('Error fetching ideas:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    if (!user) return

    try {
      // Get total ideas count
      const { count: ideasCount } = await supabase
        .from('ideas')
        .select('*', { count: 'exact', head: true })
        .eq('uploader_id', user.id)

      // Get total votes count
      const { count: votesCount } = await supabase
        .from('votes')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      // Get total feedback count
      const { count: feedbackCount } = await supabase
        .from('feedback')
        .select('*', { count: 'exact', head: true })
        .eq('validator_id', user.id)

      setStats({
        totalIdeas: ideasCount || 0,
        totalVotes: votesCount || 0,
        totalFeedback: feedbackCount || 0
      })
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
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
              <h1 className="text-3xl font-bold text-gray-900">My Dashboard</h1>
              <p className="mt-1 text-sm text-gray-500">
                Welcome back, {userProfile?.full_name || user?.email}
              </p>
            </div>
            <div className="mt-4 sm:mt-0">
              <Link to="/upload">
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Submit New Idea
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <TrendingUp className="h-8 w-8 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">My Ideas</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.totalIdeas}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Users className="h-8 w-8 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Votes Cast</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.totalVotes}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <MessageSquare className="h-8 w-8 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Feedback Given</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.totalFeedback}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* My Ideas */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">My Ideas</h2>
            <Link to="/feed" className="text-blue-600 hover:text-blue-500">
              View All Ideas
            </Link>
          </div>

          {myIdeas.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <TrendingUp className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No ideas yet</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Get started by submitting your first idea.
                </p>
                <div className="mt-6">
                  <Link to="/upload">
                    <Button>
                      <Plus className="w-4 h-4 mr-2" />
                      Submit Idea
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {myIdeas.map((idea) => (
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
                          <MessageSquare className="w-4 h-4 mr-1" />
                          {idea.feedback?.length || 0} feedback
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
                      <div className="flex items-center space-x-2">
                        <Link to={`/idea/${idea.id}`}>
                          <Button variant="outline" size="sm">
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
