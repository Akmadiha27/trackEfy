import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { IdeaWithDetails, FeedbackFormData, VoteType } from '../types'
import { Card, CardContent, CardHeader, CardTitle, Button, Textarea, Badge } from './ui'
import { ArrowLeft, ThumbsUp, ThumbsDown, HelpCircle, MessageSquare, TrendingUp, Users, Clock, Upload } from 'lucide-react'
import { formatDate, getVoteTypeColor, calculateVotePercentages } from '../lib/utils'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts'

const COLORS = {
  upvote: '#10B981',
  downvote: '#EF4444',
  maybe: '#F59E0B'
}

export function IdeaDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user, userProfile } = useAuth()
  const [idea, setIdea] = useState<IdeaWithDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [feedbackForm, setFeedbackForm] = useState<FeedbackFormData>({
    mcq_answers: {},
    text_opinion: '',
    vote_type: 'upvote'
  })
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false)
  const [userVote, setUserVote] = useState<VoteType | null>(null)
  const [userFeedback, setUserFeedback] = useState<any>(null)

  useEffect(() => {
    if (id) {
      fetchIdea()
      fetchUserVote()
      fetchUserFeedback()
    }
  }, [id, user])

  const fetchIdea = async () => {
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
        .eq('id', id)
        .single()

      if (error) throw error

      // Calculate vote counts
      const voteCounts = {
        upvote: data.votes.filter((v: any) => v.vote_type === 'upvote').length,
        downvote: data.votes.filter((v: any) => v.vote_type === 'downvote').length,
        maybe: data.votes.filter((v: any) => v.vote_type === 'maybe').length
      }

      setIdea({
        ...data,
        vote_counts: voteCounts
      })
    } catch (error) {
      console.error('Error fetching idea:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchUserVote = async () => {
    if (!user || !id) return

    try {
      const { data } = await supabase
        .from('votes')
        .select('vote_type')
        .eq('idea_id', id)
        .eq('user_id', user.id)
        .single()

      if (data) {
        setUserVote(data.vote_type)
      }
    } catch (error) {
      // User hasn't voted yet
    }
  }

  const fetchUserFeedback = async () => {
    if (!user || !id) return

    try {
      const { data } = await supabase
        .from('feedback')
        .select('*')
        .eq('idea_id', id)
        .eq('validator_id', user.id)
        .single()

      if (data) {
        setUserFeedback(data)
        setFeedbackForm({
          mcq_answers: data.mcq_answers,
          text_opinion: data.text_opinion,
          vote_type: data.vote_type
        })
      }
    } catch (error) {
      // User hasn't provided feedback yet
    }
  }

  const handleVote = async (voteType: VoteType) => {
    if (!user || !id) return

    try {
      if (userVote === voteType) {
        // Remove vote
        await supabase
          .from('votes')
          .delete()
          .eq('idea_id', id)
          .eq('user_id', user.id)
        setUserVote(null)
      } else {
        // Update or insert vote
        await supabase
          .from('votes')
          .upsert({
            idea_id: id,
            user_id: user.id,
            vote_type: voteType
          })
        setUserVote(voteType)
      }

      // Refresh idea data
      fetchIdea()
    } catch (error) {
      console.error('Error voting:', error)
    }
  }

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !id) return

    setIsSubmittingFeedback(true)

    try {
      const feedbackData = {
        idea_id: id,
        validator_id: user.id,
        mcq_answers: feedbackForm.mcq_answers,
        text_opinion: feedbackForm.text_opinion,
        vote_type: feedbackForm.vote_type
      }

      if (userFeedback) {
        // Update existing feedback
        await supabase
          .from('feedback')
          .update(feedbackData)
          .eq('id', userFeedback.id)
      } else {
        // Create new feedback
        await supabase
          .from('feedback')
          .insert(feedbackData)
      }

      // Also update vote
      await supabase
        .from('votes')
        .upsert({
          idea_id: id,
          user_id: user.id,
          vote_type: feedbackForm.vote_type
        })

      setUserVote(feedbackForm.vote_type)
      fetchIdea()
      fetchUserFeedback()
    } catch (error) {
      console.error('Error submitting feedback:', error)
    } finally {
      setIsSubmittingFeedback(false)
    }
  }

  const handleMCQAnswer = (mcqId: string, answer: number) => {
    setFeedbackForm(prev => ({
      ...prev,
      mcq_answers: {
        ...prev.mcq_answers,
        [mcqId]: answer
      }
    }))
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!idea) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Idea not found</h1>
          <Button onClick={() => navigate('/feed')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Feed
          </Button>
        </div>
      </div>
    )
  }

  const chartData = [
    { name: 'Upvotes', value: idea.vote_counts.upvote, color: COLORS.upvote },
    { name: 'Downvotes', value: idea.vote_counts.downvote, color: COLORS.downvote },
    { name: 'Maybe', value: idea.vote_counts.maybe, color: COLORS.maybe }
  ]

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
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
          
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{idea.title}</h1>
              <p className="text-xl text-gray-600 mb-4">{idea.tagline}</p>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <div className="flex items-center">
                  <Users className="w-4 h-4 mr-1" />
                  {idea.uploader.full_name}
                </div>
                <div className="flex items-center">
                  <Clock className="w-4 h-4 mr-1" />
                  {formatDate(idea.created_at)}
                </div>
                <Badge className={getVoteTypeColor(idea.status)}>
                  {idea.status}
                </Badge>
              </div>
            </div>
            
            {/* Voting Controls */}
            {user && (
              <div className="flex items-center space-x-2">
                <Button
                  variant={userVote === 'upvote' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => handleVote('upvote')}
                >
                  <ThumbsUp className="w-4 h-4 mr-1" />
                  {idea.vote_counts.upvote}
                </Button>
                <Button
                  variant={userVote === 'downvote' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => handleVote('downvote')}
                >
                  <ThumbsDown className="w-4 h-4 mr-1" />
                  {idea.vote_counts.downvote}
                </Button>
                <Button
                  variant={userVote === 'maybe' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => handleVote('maybe')}
                >
                  <HelpCircle className="w-4 h-4 mr-1" />
                  {idea.vote_counts.maybe}
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <Card>
              <CardHeader>
                <CardTitle>Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 whitespace-pre-wrap">{idea.description}</p>
              </CardContent>
            </Card>

            {/* Tags and Industry */}
            <Card>
              <CardHeader>
                <CardTitle>Details</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Tags</h4>
                    <div className="flex flex-wrap gap-2">
                      {idea.tags.map((tag, index) => (
                        <Badge key={index} variant="secondary">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Market/Industry</h4>
                    <Badge variant="default">{idea.market_industry}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Media Files */}
            {idea.media_urls && idea.media_urls.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Media Files</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {idea.media_urls.map((url, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <img
                          src={url}
                          alt={`Media ${index + 1}`}
                          className="w-full h-48 object-cover rounded"
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Feedback */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <MessageSquare className="w-5 h-5 mr-2" />
                  Validator Feedback
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {idea.feedback.map((feedback, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium">{feedback.validator.full_name}</span>
                        <Badge className={getVoteTypeColor(feedback.vote_type)}>
                          {feedback.vote_type}
                        </Badge>
                      </div>
                      <p className="text-gray-700">{feedback.text_opinion}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Analytics */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2" />
                  Vote Analytics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 space-y-2">
                  {chartData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div
                          className="w-3 h-3 rounded-full mr-2"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-sm">{item.name}</span>
                      </div>
                      <span className="text-sm font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* MCQ Questions */}
            {idea.mcqs && idea.mcqs.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Validation Questions</CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                    {idea.mcqs.map((mcq) => (
                      <div key={mcq.id} className="space-y-2">
                        <h4 className="font-medium text-gray-900">{mcq.question}</h4>
                        <div className="space-y-1">
                          {mcq.options.map((option, index) => (
                            <label key={index} className="flex items-center">
                              <input
                                type="radio"
                                name={`mcq-${mcq.id}`}
                                value={index}
                                checked={feedbackForm.mcq_answers[mcq.id] === index}
                                onChange={() => handleMCQAnswer(mcq.id, index)}
                                className="mr-2"
                              />
                              <span className="text-sm">{option}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}

                    <Textarea
                      label="Your Opinion"
                      value={feedbackForm.text_opinion}
                      onChange={(e) => setFeedbackForm(prev => ({
                        ...prev,
                        text_opinion: e.target.value
                      }))}
                      placeholder="Share your thoughts about this idea..."
                      rows={3}
                      required
                    />

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Your Vote
                      </label>
                      <div className="space-y-2">
                        {(['upvote', 'downvote', 'maybe'] as VoteType[]).map((voteType) => (
                          <label key={voteType} className="flex items-center">
                            <input
                              type="radio"
                              name="vote_type"
                              value={voteType}
                              checked={feedbackForm.vote_type === voteType}
                              onChange={(e) => setFeedbackForm(prev => ({
                                ...prev,
                                vote_type: e.target.value as VoteType
                              }))}
                              className="mr-2"
                            />
                            <span className="text-sm capitalize">{voteType}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <Button
                      type="submit"
                      loading={isSubmittingFeedback}
                      className="w-full"
                    >
                      {userFeedback ? 'Update Feedback' : 'Submit Feedback'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
