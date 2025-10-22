# Deployment Guide
## Idea Validation Portal - Adventure Park Incubation Center

This guide covers deploying the Idea Validation Portal to production environments.

## 🚀 Deployment Overview

The application consists of two main components:
1. **Frontend**: React app deployed to Vercel/Netlify
2. **Backend**: Supabase (Database + Edge Functions + Storage)

## 📋 Pre-deployment Checklist

- [ ] Supabase project created and configured
- [ ] Database migration applied
- [ ] Edge Functions deployed
- [ ] Environment variables set
- [ ] Google Gemini API key obtained
- [ ] Domain name configured (optional)

## 🔧 Backend Deployment (Supabase)

### 1. Database Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Go to SQL Editor and run the migration:
   ```sql
   -- Copy and paste the contents of supabase/migrations/001_initial_schema.sql
   ```
3. Verify tables are created in the Table Editor

### 2. Edge Functions Deployment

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

Set these in Supabase Dashboard > Settings > Edge Functions:

```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GEMINI_API_KEY=your_gemini_api_key
```

### 4. Storage Configuration

1. Go to Storage in Supabase Dashboard
2. Create bucket named `idea-media`
3. Set it as public
4. Configure RLS policies (already included in migration)

## 🌐 Frontend Deployment (Vercel)

### Option 1: Vercel (Recommended)

1. **Connect Repository**
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Select the project

2. **Configure Build Settings**
   - Framework Preset: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`

3. **Set Environment Variables**
   ```
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Deploy**
   - Click "Deploy"
   - Wait for deployment to complete
   - Your app will be available at `https://your-project.vercel.app`

### Option 2: Netlify

1. **Connect Repository**
   - Go to [netlify.com](https://netlify.com)
   - Connect your GitHub repository

2. **Configure Build Settings**
   - Build Command: `npm run build`
   - Publish Directory: `dist`

3. **Set Environment Variables**
   - Go to Site Settings > Environment Variables
   - Add the same variables as Vercel

4. **Deploy**
   - Trigger deployment
   - Your app will be available at `https://your-project.netlify.app`

## 🔐 Security Configuration

### 1. Supabase RLS Policies

Ensure Row Level Security is enabled and policies are active:
- Check in Supabase Dashboard > Authentication > Policies
- Verify all tables have appropriate policies

### 2. CORS Configuration

Update CORS settings in Supabase if needed:
- Go to Settings > API
- Add your frontend domain to allowed origins

### 3. API Rate Limiting

Configure rate limits in Supabase:
- Go to Settings > API
- Set appropriate rate limits for your use case

## 📊 Monitoring and Analytics

### 1. Supabase Monitoring

- Monitor Edge Function logs
- Check database performance
- Review authentication metrics

### 2. Frontend Analytics

Consider adding analytics:
- Google Analytics
- Vercel Analytics
- Custom event tracking

## 🔄 CI/CD Pipeline

### GitHub Actions (Optional)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Vercel

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
      - run: npm run build
      - uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          working-directory: ./
```

## 🧪 Testing Deployment

### 1. Smoke Tests

After deployment, test these features:
- [ ] User registration and login
- [ ] Idea submission
- [ ] MCQ generation
- [ ] Voting and feedback
- [ ] Analytics dashboard
- [ ] File uploads

### 2. Performance Tests

- Test page load times
- Check Edge Function response times
- Verify database query performance

## 🚨 Troubleshooting

### Common Issues

#### Edge Functions Not Working
```bash
# Check function logs
supabase functions logs generate-mcqs
supabase functions logs generate-analysis

# Redeploy if needed
supabase functions deploy generate-mcqs
```

#### Database Connection Issues
- Verify RLS policies
- Check API keys
- Review connection limits

#### Frontend Build Errors
- Check environment variables
- Verify all dependencies are installed
- Review build logs

### Debug Commands

```bash
# Check Supabase status
supabase status

# View function logs
supabase functions logs

# Test database connection
supabase db ping
```

## 📈 Scaling Considerations

### Database Scaling
- Monitor connection usage
- Consider connection pooling
- Optimize queries with indexes

### Edge Function Scaling
- Monitor function execution times
- Consider caching strategies
- Optimize AI API calls

### Frontend Scaling
- Use CDN for static assets
- Implement caching strategies
- Monitor Core Web Vitals

## 🔄 Maintenance

### Regular Tasks
- [ ] Update dependencies monthly
- [ ] Monitor error logs weekly
- [ ] Backup database monthly
- [ ] Review security policies quarterly

### Updates
- Keep Supabase CLI updated
- Monitor for security patches
- Update Edge Functions as needed

## 📞 Support

For deployment issues:
1. Check Supabase documentation
2. Review Vercel/Netlify logs
3. Contact the development team
4. Check GitHub issues

---

**Deployment completed successfully! 🎉**

Your Idea Validation Portal is now live and ready for users.
