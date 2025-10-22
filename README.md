# Idea Validation Portal
## Adventure Park Incubation Center - Massive Tank, Hyderabad

A comprehensive full-stack platform for idea incubation and validation, built with React, TypeScript, Tailwind CSS, and Supabase. The portal supports Campus Lead and Non-Campus Lead roles, AI-powered MCQ generation, real-time feedback, and analytics.

## 🚀 Features

### Core Functionality
- **User Authentication**: Google OAuth and email signup with role management
- **Idea Submission**: Upload ideas with media files, tags, and market categorization
- **AI-Powered Validation**: Gemini AI generates 4 MCQs for idea validation
- **Real-time Feedback**: Live voting and feedback system with WebSocket updates
- **Analytics Dashboard**: Pie charts, vote summaries, and exportable reports
- **Campus Management**: Campus Lead dashboard for idea management and analytics

### User Roles
- **Campus Lead**: Can view campus-specific ideas, manage status, export analytics
- **Regular User**: Can submit ideas, vote, provide feedback, view public feed

### AI Integration
- **MCQ Generation**: 4 validated questions covering market, competition, viability, and target customer
- **Feedback Analysis**: AI summarizes feedback by vote type and provides recommendations
- **Smart Insights**: Automated analysis with strengths, weaknesses, and next steps

## 🛠 Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS** for styling
- **Recharts** for data visualization
- **Lucide React** for icons
- **React Router** for navigation

### Backend
- **Supabase** for database and authentication
- **PostgreSQL** with Row Level Security (RLS)
- **Supabase Edge Functions** for serverless API
- **Google Gemini AI** for MCQ generation and analysis

### Deployment
- **Frontend**: Vercel/Netlify
- **Backend**: Supabase (Database + Edge Functions)
- **Storage**: Supabase Storage for media files

## 📋 Prerequisites

- Node.js 18+ and npm/yarn
- Supabase account
- Google Cloud account (for Gemini AI API)
- Git

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd idea-validation-portal
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your project URL and anon key
3. Run the database migration:

```bash
# Copy the migration file to your Supabase SQL editor
# File: supabase/migrations/001_initial_schema.sql
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp env.example .env
```

Update the values:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 5. Set Up Edge Functions

1. Install Supabase CLI:
```bash
npm install -g supabase
```

2. Login to Supabase:
```bash
supabase login
```

3. Link your project:
```bash
supabase link --project-ref your-project-id
```

4. Deploy Edge Functions:
```bash
supabase functions deploy generate-mcqs
supabase functions deploy generate-analysis
```

5. Set Edge Function environment variables in Supabase Dashboard:
   - Go to Settings > Edge Functions
   - Add the following secrets:
     - `SUPABASE_URL`: Your Supabase project URL
     - `SUPABASE_SERVICE_ROLE_KEY`: Your service role key
     - `GEMINI_API_KEY`: Your Google Gemini API key

### 6. Get Google Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Add it to your Edge Function environment variables

### 7. Run the Development Server

```bash
npm run dev
```

Visit `http://localhost:5173` to see the application.

## 🗄 Database Schema

### Tables

#### `users`
- Extends Supabase auth.users
- Stores user profiles, campus information, and role data

#### `ideas`
- Stores submitted ideas with metadata
- Includes AI-generated summaries and recommendations

#### `mcqs`
- AI-generated multiple choice questions
- Categorized by validation type (market, competition, etc.)

#### `feedback`
- Validator responses to MCQs and text opinions
- Linked to vote types

#### `votes`
- Simple upvote/downvote/maybe voting system

### Key Features
- **Row Level Security (RLS)** for data protection
- **Real-time subscriptions** for live updates
- **Automated triggers** for data consistency
- **Optimized indexes** for performance

## 🔧 API Endpoints

### Edge Functions

#### `generate-mcqs`
- **Purpose**: Generate 4 MCQs for idea validation
- **Input**: `idea_id`, `idea_title`, `idea_description`, `idea_tags`, `market_industry`
- **Output**: Array of MCQ objects with questions, options, and correct answers

#### `generate-analysis`
- **Purpose**: Analyze feedback and generate insights
- **Input**: `idea_id`
- **Output**: Summary, recommendations, strengths, weaknesses, next steps

## 🎨 UI Components

### Pages
- **Public Feed**: Browse and search ideas
- **Idea Upload**: Submit new ideas with media
- **Idea Detail**: View idea, vote, provide feedback
- **Dashboard**: Personal idea management
- **Admin Dashboard**: Campus Lead analytics and management

### Components
- **AuthForm**: Authentication with role selection
- **IdeaCard**: Idea display with voting controls
- **MCQForm**: MCQ validation interface
- **AnalyticsCharts**: Vote distribution and trends
- **FileUpload**: Media file handling

## 🔐 Security

### Authentication
- Supabase Auth with Google OAuth
- Email/password authentication
- Role-based access control

### Data Protection
- Row Level Security (RLS) policies
- API key protection in Edge Functions
- Secure file upload with validation

### Privacy
- User data encryption
- Secure media storage
- Anonymous voting options

## 📊 Analytics Features

### Vote Analytics
- Real-time vote counts
- Percentage breakdowns
- Trend analysis

### Feedback Analysis
- AI-powered sentiment analysis
- Categorized feedback summaries
- Actionable insights

### Export Options
- CSV export for Campus Leads
- Filtered data views
- Custom date ranges

## 🚀 Deployment

### Frontend (Vercel)

1. Connect your GitHub repository to Vercel
2. Set environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Deploy

### Backend (Supabase)

1. Deploy Edge Functions:
```bash
supabase functions deploy
```

2. Set environment variables in Supabase Dashboard
3. Configure RLS policies
4. Set up storage buckets

### Environment Variables

#### Frontend (.env)
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

#### Edge Functions (Supabase Dashboard)
```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GEMINI_API_KEY=your_gemini_api_key
```

## 🧪 Testing

### Unit Tests
```bash
npm run test
```

### Edge Function Tests
```bash
# Test MCQ generation
curl -X POST 'https://your-project-id.supabase.co/functions/v1/generate-mcqs' \
  -H 'Authorization: Bearer your-anon-key' \
  -H 'Content-Type: application/json' \
  -d '{"idea_id": "test-id", "idea_title": "Test Idea", "idea_description": "Test Description", "idea_tags": ["test"], "market_industry": "Technology"}'
```

## 📝 API Documentation

### Authentication
All API calls require authentication via Supabase Auth.

### Rate Limits
- Edge Functions: 1000 requests/hour per user
- Database: Standard Supabase limits
- Storage: 1GB per project

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

### Common Issues

#### Edge Functions Not Working
- Check environment variables in Supabase Dashboard
- Verify API keys are correct
- Check function logs in Supabase Dashboard

#### Authentication Issues
- Verify Supabase URL and keys
- Check RLS policies
- Ensure Google OAuth is configured

#### Database Errors
- Run migration scripts
- Check RLS policies
- Verify user permissions

### Getting Help
- Check Supabase documentation
- Review Edge Function logs
- Contact support team

## 🔄 Updates and Maintenance

### Regular Tasks
- Monitor Edge Function performance
- Update dependencies
- Review and update RLS policies
- Backup database regularly

### Scaling Considerations
- Database connection pooling
- Edge Function optimization
- CDN for media files
- Caching strategies

## 📈 Future Enhancements

### Planned Features
- Email notifications
- Advanced analytics
- Mobile app
- Integration with external tools
- Advanced AI features

### Technical Improvements
- Performance optimization
- Enhanced security
- Better error handling
- Comprehensive testing

---

**Built with ❤️ for Adventure Park Incubation Center - Massive Tank, Hyderabad**
