import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { IdeaWithDetails, User } from '../types'
import { Card, CardContent, CardHeader, CardTitle, Button, Badge, Select } from './ui'
import { TrendingUp, Users, MessageSquare, Download, Filter, BarChart3 } from 'lucide-react'
import { formatRelativeTime, getStatusColor, calculateVotePercentages, downloadCSV } from '../lib/utils'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'

const COLORS = {
  upvote: '#10B981',
  downvote: '#EF4444',
  maybe: '#F59E0B'
}

export function AdminDashboard() {
  const { userProfile } = useAuth()
  const [ideas, setIdeas] = useState<IdeaWithDetails[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [stats, setStats] = useState({
    totalIdeas: 0,
    totalUsers: 0,
    totalVotes: 0,
    totalFeedback: 0,
    campusIdeas: 0
  })

  useEffect(() => {
    if (userProfile?.is_campus_lead) {
      fetchData()
    }
  }, [userProfile, filterStatus])

  const fetchData = async () => {
    try {
      setLoading(true)

      // Fetch ideas from the campus
      let ideasQuery = supabase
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

      if (userProfile?.campus_name) {
        ideasQuery = ideasQuery.eq('uploader.campus_name', userProfile.campus_name)
      }

      if (filterStatus !== 'all') {
        ideasQuery = ideasQuery.eq('status', filterStatus)
      }

      const { data: ideasData, error: ideasError } = await ideasQuery.order('created_at', { ascending: false })

      if (ideasError) throw ideasError

      // Calculate vote counts for each idea
      const ideasWithVotes = ideasData.map((idea: any) => ({
        ...idea,
        vote_counts: calculateVotePercentages({
          upvote: idea.votes.filter((v: any) => v.vote_type === 'upvote').length,
          downvote: idea.votes.filter((v: any) => v.vote_type === 'downvote').length,
          maybe: idea.votes.filter((v: any) => v.vote_type === 'maybe').length
        })
      }))

      setIdeas(ideasWithVotes)

      // Fetch users from the campus
      let usersQuery = supabase
        .from('users')
        .select('*')

      if (userProfile?.campus_name) {
        usersQuery = usersQuery.eq('campus_name', userProfile.campus_name)
      }

      const { data: usersData, error: usersError } = await usersQuery

      if (usersError) throw usersError
      setUsers(usersData)

      // Calculate stats
      const totalIdeas = ideasData.length
      const totalUsers = usersData.length
      const totalVotes = ideasData.reduce((sum: number, idea: any) => sum + (idea.votes?.length || 0), 0)
      const totalFeedback = ideasData.reduce((sum: number, idea: any) => sum + (idea.feedback?.length || 0), 0)
      const campusIdeas = ideasData.filter((idea: any) => idea.uploader.campus_name === userProfile?.campus_name).length

      setStats({
        totalIdeas,
        totalUsers,
        totalVotes,
        totalFeedback,
        campusIdeas
      })
    } catch (error) {
      console.error('Error fetching admin data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = async (ideaId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('ideas')
        .update({ status: newStatus })
        .eq('id', ideaId)

      if (error) throw error

      // Refresh data
      fetchData()
    } catch (error) {
      console.error('Error updating status:', error)
    }
  }

  const exportToCSV = () => {
    const csvData = ideas.map(idea => ({
      title: idea.title,
      tagline: idea.tagline,
      status: idea.status,
      uploader: idea.uploader.full_name,
      campus: idea.uploader.campus_name,
      votes: idea.votes?.length || 0,
      feedback: idea.feedback?.length || 0,
      created_at: idea.created_at,
      tags: idea.tags.join(', '),
      market_industry: idea.market_industry
    }))

    downloadCSV(csvData, `ideas-${userProfile?.campus_name || 'all'}-${new Date().toISOString().split('T')[0]}.csv`)
  }

  const getStatusDistribution = () => {
    const statusCounts = ideas.reduce((acc: any, idea) => {
      acc[idea.status] = (acc[idea.status] || 0) + 1
      return acc
    }, {})

    return Object.entries(statusCounts).map(([status, count]) => ({
      status,
      count,
      color: getStatusColor(status as any).includes('green') ? '#10B981' : 
             getStatusColor(status as any).includes('red') ? '#EF4444' : 
             getStatusColor(status as any).includes('blue') ? '#3B82F6' : '#6B7280'
    }))
  }

  const getVoteDistribution = () => {
    const voteCounts = ideas.reduce((acc: any, idea) => {
      acc.upvote = (acc.upvote || 0) + idea.vote_counts.upvote
      acc.downvote = (acc.downvote || 0) + idea.vote_counts.downvote
      acc.maybe = (acc.maybe || 0) + idea.vote_counts.maybe
      return acc
    }, {})

    return [
      { name: 'Upvotes', value: voteCounts.upvote || 0, color: COLORS.upvote },
      { name: 'Downvotes', value: voteCounts.downvote || 0, color: COLORS.downvote },
      { name: 'Maybe', value: voteCounts.maybe || 0, color: COLORS.maybe }
    ]
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!userProfile?.is_campus_lead) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
          <p className="text-gray-600">You need to be a Campus Lead to access this dashboard.</p>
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
              <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="mt-1 text-sm text-gray-500">
                Campus Lead for {userProfile.campus_name}
              </p>
            </div>
            <div className="mt-4 sm:mt-0 flex space-x-4">
              <Button variant="outline" onClick={exportToCSV}>
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <TrendingUp className="h-8 w-8 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Ideas</p>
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
                  <p className="text-sm font-medium text-gray-500">Campus Users</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.totalUsers}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <BarChart3 className="h-8 w-8 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Votes</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.totalVotes}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <MessageSquare className="h-8 w-8 text-orange-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Feedback</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.totalFeedback}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Status Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={getStatusDistribution()}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="count"
                    >
                      {getStatusDistribution().map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Vote Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={getVoteDistribution()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3B82F6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Ideas Management */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">Ideas Management</h2>
            <div className="flex items-center space-x-4">
              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                options={[
                  { value: 'all', label: 'All Status' },
                  { value: 'submitted', label: 'Submitted' },
                  { value: 'incubate', label: 'Incubating' },
                  { value: 'rejected', label: 'Rejected' },
                  { value: 'archived', label: 'Archived' }
                ]}
              />
            </div>
          </div>

          {ideas.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <TrendingUp className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No ideas found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  No ideas match the current filter criteria.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {ideas.map((idea) => (
                <Card key={idea.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-xl mb-2">{idea.title}</CardTitle>
                        <p className="text-gray-600 mb-3">{idea.tagline}</p>
                        <div className="flex flex-wrap gap-2 mb-3">
                          {idea.tags.map((tag, index) => (
                            <Badge key={index} variant="secondary">
                              {tag}
                            </Badge>
                          ))}
                          <Badge variant="default">{idea.market_industry}</Badge>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-gray-500">
                          <div className="flex items-center">
                            <Users className="w-4 h-4 mr-1" />
                            {idea.uploader.full_name}
                          </div>
                          <div className="flex items-center">
                            <Clock className="w-4 h-4 mr-1" />
                            {formatRelativeTime(idea.created_at)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Select
                          value={idea.status}
                          onChange={(e) => handleStatusChange(idea.id, e.target.value)}
                          options={[
                            { value: 'submitted', label: 'Submitted' },
                            { value: 'incubate', label: 'Incubate' },
                            { value: 'rejected', label: 'Rejected' },
                            { value: 'archived', label: 'Archived' }
                          ]}
                        />
                      </div>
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
                          <TrendingUp className="w-4 h-4 mr-1" />
                          {idea.vote_counts.upvote}% upvoted
                        </div>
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
