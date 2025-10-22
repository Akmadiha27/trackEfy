# Supabase Configuration

This directory contains the Supabase configuration files for the Idea Validation Portal.

## Structure

```
supabase/
├── migrations/
│   └── 001_initial_schema.sql    # Database schema and initial setup
├── functions/
│   ├── generate-mcqs/
│   │   └── index.ts              # MCQ generation Edge Function
│   ├── generate-analysis/
│   │   └── index.ts              # Analysis generation Edge Function
│   └── env.example              # Environment variables template
└── README.md                    # This file
```

## Setup Instructions

### 1. Database Migration

Run the migration file `001_initial_schema.sql` in your Supabase SQL editor to set up:
- Database tables and relationships
- Row Level Security (RLS) policies
- Functions and triggers
- Storage buckets and policies

### 2. Edge Functions

Deploy the Edge Functions using the Supabase CLI:

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link your project
supabase link --project-ref your-project-id

# Deploy functions
supabase functions deploy generate-mcqs
supabase functions deploy generate-analysis
```

### 3. Environment Variables

Set the following environment variables in your Supabase project dashboard (Settings > Edge Functions):

- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Your service role key
- `GEMINI_API_KEY`: Your Google Gemini API key

## Functions Overview

### generate-mcqs

Generates 4 multiple choice questions for idea validation using Google Gemini AI.

**Input:**
```json
{
  "idea_id": "uuid",
  "idea_title": "string",
  "idea_description": "string",
  "idea_tags": ["string"],
  "market_industry": "string"
}
```

**Output:**
```json
{
  "success": true,
  "mcqs": [
    {
      "question": "string",
      "options": ["string"],
      "correct_answer": 0,
      "category": "market|competition|viability|target_customer|price_sensitivity"
    }
  ]
}
```

### generate-analysis

Analyzes feedback and generates AI-powered insights and recommendations.

**Input:**
```json
{
  "idea_id": "uuid"
}
```

**Output:**
```json
{
  "success": true,
  "analysis": {
    "summary": "string",
    "recommendations": ["string"],
    "strengths": ["string"],
    "weaknesses": ["string"],
    "next_steps": ["string"]
  }
}
```

## Database Schema

The database includes the following main tables:

- `users`: User profiles and campus information
- `ideas`: Submitted ideas with metadata
- `mcqs`: AI-generated validation questions
- `feedback`: Validator responses and opinions
- `votes`: Simple voting system

## Security

- All tables have Row Level Security (RLS) enabled
- Policies ensure users can only access appropriate data
- Campus Leads have elevated permissions for their campus
- Edge Functions use service role key for database operations

## Testing

Test the Edge Functions using curl:

```bash
# Test MCQ generation
curl -X POST 'https://your-project-id.supabase.co/functions/v1/generate-mcqs' \
  -H 'Authorization: Bearer your-anon-key' \
  -H 'Content-Type: application/json' \
  -d '{"idea_id": "test-id", "idea_title": "Test Idea", "idea_description": "Test Description", "idea_tags": ["test"], "market_industry": "Technology"}'

# Test analysis generation
curl -X POST 'https://your-project-id.supabase.co/functions/v1/generate-analysis' \
  -H 'Authorization: Bearer your-anon-key' \
  -H 'Content-Type: application/json' \
  -d '{"idea_id": "test-id"}'
```

## Troubleshooting

### Common Issues

1. **Function deployment fails**: Check your Supabase CLI version and authentication
2. **Environment variables not found**: Verify they're set in the Supabase dashboard
3. **Database errors**: Ensure the migration has been run successfully
4. **RLS policy errors**: Check that policies are correctly configured

### Logs

View Edge Function logs in the Supabase dashboard under Functions > Logs.

## Support

For issues related to Supabase configuration:
- Check the [Supabase documentation](https://supabase.com/docs)
- Review Edge Function logs
- Contact the development team
