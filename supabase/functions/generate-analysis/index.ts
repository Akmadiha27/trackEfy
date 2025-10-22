import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface AnalysisRequest {
  idea_id: string
}

interface FeedbackSummary {
  vote_type: 'upvote' | 'downvote' | 'maybe'
  feedback_texts: string[]
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Parse request body
    const { idea_id }: AnalysisRequest = await req.json()

    if (!idea_id) {
      return new Response(
        JSON.stringify({ error: 'Missing idea_id' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Fetch idea and feedback data
    const { data: idea, error: ideaError } = await supabaseClient
      .from('ideas')
      .select(`
        *,
        feedback:feedback(*),
        votes(*)
      `)
      .eq('id', idea_id)
      .single()

    if (ideaError || !idea) {
      return new Response(
        JSON.stringify({ error: 'Idea not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Group feedback by vote type
    const feedbackByVoteType: FeedbackSummary[] = [
      { vote_type: 'upvote', feedback_texts: [] },
      { vote_type: 'downvote', feedback_texts: [] },
      { vote_type: 'maybe', feedback_texts: [] }
    ]

    idea.feedback.forEach((feedback: any) => {
      const voteType = feedback.vote_type as 'upvote' | 'downvote' | 'maybe'
      const summary = feedbackByVoteType.find(s => s.vote_type === voteType)
      if (summary) {
        summary.feedback_texts.push(feedback.text_opinion)
      }
    })

    // Calculate vote counts
    const voteCounts = {
      upvote: idea.votes.filter((v: any) => v.vote_type === 'upvote').length,
      downvote: idea.votes.filter((v: any) => v.vote_type === 'downvote').length,
      maybe: idea.votes.filter((v: any) => v.vote_type === 'maybe').length
    }

    // Generate AI analysis
    const analysis = await generateAnalysis({
      idea,
      feedbackByVoteType,
      voteCounts
    })

    // Update idea with AI analysis
    await supabaseClient
      .from('ideas')
      .update({
        ai_summary: analysis.summary,
        ai_recommendations: analysis.recommendations.join('\n\n')
      })
      .eq('id', idea_id)

    return new Response(
      JSON.stringify({ 
        success: true, 
        analysis: {
          summary: analysis.summary,
          recommendations: analysis.recommendations,
          strengths: analysis.strengths,
          weaknesses: analysis.weaknesses,
          next_steps: analysis.next_steps
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Error generating analysis:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

async function generateAnalysis(data: {
  idea: any
  feedbackByVoteType: FeedbackSummary[]
  voteCounts: { upvote: number; downvote: number; maybe: number }
}) {
  const geminiApiKey = Deno.env.get('GEMINI_API_KEY')
  
  if (!geminiApiKey) {
    throw new Error('GEMINI_API_KEY not found in environment variables')
  }

  const prompt = `
Analyze this business idea based on the provided feedback and vote data. Provide a comprehensive analysis with actionable recommendations.

Idea Details:
- Title: ${data.idea.title}
- Description: ${data.idea.description}
- Tags: ${data.idea.tags.join(', ')}
- Market/Industry: ${data.idea.market_industry}

Vote Distribution:
- Upvotes: ${data.voteCounts.upvote}
- Downvotes: ${data.voteCounts.downvote}
- Maybe: ${data.voteCounts.maybe}

Feedback by Vote Type:
${data.feedbackByVoteType.map(f => `
${f.vote_type.toUpperCase()} (${f.feedback_texts.length} responses):
${f.feedback_texts.map(text => `- ${text}`).join('\n')}
`).join('\n')}

Provide your analysis in the following JSON format:
{
  "summary": "A comprehensive 2-3 paragraph summary of the idea's potential, key strengths, and main concerns based on the feedback",
  "recommendations": [
    "Specific actionable recommendation 1",
    "Specific actionable recommendation 2",
    "Specific actionable recommendation 3"
  ],
  "strengths": [
    "Key strength 1",
    "Key strength 2",
    "Key strength 3"
  ],
  "weaknesses": [
    "Main weakness 1",
    "Main weakness 2",
    "Main weakness 3"
  ],
  "next_steps": [
    "Immediate next step 1",
    "Immediate next step 2",
    "Immediate next step 3"
  ]
}

Focus on:
1. Market viability and potential
2. Competitive positioning
3. Implementation challenges
4. Customer validation insights
5. Resource requirements
6. Risk assessment

Make recommendations specific and actionable. Consider the vote distribution and feedback patterns in your analysis.

Return only the JSON object, no additional text.
`

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${geminiApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        }
      })
    })

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status} ${response.statusText}`)
    }

    const responseData = await response.json()
    const generatedText = responseData.candidates?.[0]?.content?.parts?.[0]?.text

    if (!generatedText) {
      throw new Error('No content generated by Gemini')
    }

    // Parse the JSON response
    const cleanText = generatedText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const analysis = JSON.parse(cleanText)

    // Validate the response structure
    if (!analysis.summary || !Array.isArray(analysis.recommendations) || 
        !Array.isArray(analysis.strengths) || !Array.isArray(analysis.weaknesses) ||
        !Array.isArray(analysis.next_steps)) {
      throw new Error('Invalid analysis format')
    }

    return analysis

  } catch (error) {
    console.error('Error calling Gemini API:', error)
    
    // Fallback: return default analysis
    return generateFallbackAnalysis(data)
  }
}

function generateFallbackAnalysis(data: {
  idea: any
  feedbackByVoteType: FeedbackSummary[]
  voteCounts: { upvote: number; downvote: number; maybe: number }
}) {
  const totalVotes = data.voteCounts.upvote + data.voteCounts.downvote + data.voteCounts.maybe
  const upvotePercentage = totalVotes > 0 ? Math.round((data.voteCounts.upvote / totalVotes) * 100) : 0

  return {
    summary: `The idea "${data.idea.title}" has received ${totalVotes} votes with ${upvotePercentage}% positive sentiment. The concept shows potential in the ${data.idea.market_industry} market, but requires further validation and refinement based on the feedback received.`,
    recommendations: [
      "Conduct more detailed market research to validate customer demand",
      "Develop a minimum viable product (MVP) to test core assumptions",
      "Create a detailed business plan with financial projections"
    ],
    strengths: [
      "Addresses a specific market need",
      "Has clear target audience",
      "Shows innovation potential"
    ],
    weaknesses: [
      "Needs more market validation",
      "Requires significant resources to implement",
      "Competitive landscape unclear"
    ],
    next_steps: [
      "Gather more customer feedback through surveys or interviews",
      "Research competitors and identify differentiation opportunities",
      "Develop a prototype or proof of concept"
    ]
  }
}
