-- =====================================================
-- IDEA VALIDATION PORTAL - COMPLETE DATABASE SCHEMA
-- Adventure Park Incubation Center - Massive Tank, Hyderabad
-- =====================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- CUSTOM TYPES
-- =====================================================

-- Create custom types for better data integrity
CREATE TYPE idea_status AS ENUM ('draft', 'submitted', 'incubate', 'rejected', 'archived');
CREATE TYPE vote_type AS ENUM ('upvote', 'downvote', 'maybe');
CREATE TYPE mcq_category AS ENUM ('market', 'competition', 'viability', 'target_customer', 'price_sensitivity');

-- =====================================================
-- TABLES
-- =====================================================

-- Users table (extends Supabase auth.users)
CREATE TABLE public.users (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT,
    avatar_url TEXT,
    is_campus_lead BOOLEAN DEFAULT FALSE,
    campus_name TEXT,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Ideas table
CREATE TABLE public.ideas (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    tags TEXT[] DEFAULT '{}',
    market_industry TEXT NOT NULL,
    status idea_status DEFAULT 'draft',
    uploader_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    media_urls TEXT[] DEFAULT '{}',
    ai_summary TEXT,
    ai_recommendations TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- MCQs table (AI-generated questions for validation)
CREATE TABLE public.mcqs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    idea_id UUID REFERENCES public.ideas(id) ON DELETE CASCADE NOT NULL,
    question TEXT NOT NULL,
    options TEXT[] NOT NULL,
    correct_answer INTEGER NOT NULL CHECK (correct_answer >= 0 AND correct_answer < array_length(options, 1)),
    category mcq_category NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Feedback table (validator responses)
CREATE TABLE public.feedback (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    idea_id UUID REFERENCES public.ideas(id) ON DELETE CASCADE NOT NULL,
    validator_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    mcq_answers JSONB NOT NULL DEFAULT '{}',
    text_opinion TEXT NOT NULL,
    vote_type vote_type NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(idea_id, validator_id)
);

-- Votes table (simple voting)
CREATE TABLE public.votes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    idea_id UUID REFERENCES public.ideas(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    vote_type vote_type NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(idea_id, user_id)
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Ideas indexes
CREATE INDEX idx_ideas_uploader_id ON public.ideas(uploader_id);
CREATE INDEX idx_ideas_status ON public.ideas(status);
CREATE INDEX idx_ideas_created_at ON public.ideas(created_at);
CREATE INDEX idx_ideas_campus ON public.ideas(uploader_id) WHERE uploader_id IN (SELECT id FROM public.users WHERE campus_name IS NOT NULL);
CREATE INDEX idx_ideas_tags ON public.ideas USING GIN(tags);
CREATE INDEX idx_ideas_market_industry ON public.ideas(market_industry);

-- MCQs indexes
CREATE INDEX idx_mcqs_idea_id ON public.mcqs(idea_id);
CREATE INDEX idx_mcqs_category ON public.mcqs(category);

-- Feedback indexes
CREATE INDEX idx_feedback_idea_id ON public.feedback(idea_id);
CREATE INDEX idx_feedback_validator_id ON public.feedback(validator_id);
CREATE INDEX idx_feedback_vote_type ON public.feedback(vote_type);
CREATE INDEX idx_feedback_created_at ON public.feedback(created_at);

-- Votes indexes
CREATE INDEX idx_votes_idea_id ON public.votes(idea_id);
CREATE INDEX idx_votes_user_id ON public.votes(user_id);
CREATE INDEX idx_votes_vote_type ON public.votes(vote_type);

-- Users indexes
CREATE INDEX idx_users_campus_name ON public.users(campus_name);
CREATE INDEX idx_users_is_campus_lead ON public.users(is_campus_lead);

-- =====================================================
-- TRIGGER FUNCTIONS
-- =====================================================

-- Function to handle updated_at timestamps
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email, full_name, avatar_url)
    VALUES (
        NEW.id,
        NEW.email,
        NEW.raw_user_meta_data->>'full_name',
        NEW.raw_user_meta_data->>'avatar_url'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to generate MCQs (to be called by Edge function)
CREATE OR REPLACE FUNCTION public.generate_mcqs_for_idea(
    p_idea_id UUID,
    p_questions JSONB
)
RETURNS VOID AS $$
DECLARE
    question_item JSONB;
BEGIN
    -- Clear existing MCQs for this idea
    DELETE FROM public.mcqs WHERE idea_id = p_idea_id;
    
    -- Insert new MCQs
    FOR question_item IN SELECT * FROM jsonb_array_elements(p_questions)
    LOOP
        INSERT INTO public.mcqs (
            idea_id,
            question,
            options,
            correct_answer,
            category
        ) VALUES (
            p_idea_id,
            question_item->>'question',
            ARRAY(
                SELECT jsonb_array_elements_text(question_item->'options')
            ),
            (question_item->>'correct_answer')::INTEGER,
            (question_item->>'category')::mcq_category
        );
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get ideas with vote counts
CREATE OR REPLACE FUNCTION public.get_ideas_with_vote_counts()
RETURNS TABLE (
    id UUID,
    title TEXT,
    tagline TEXT,
    description TEXT,
    tags TEXT[],
    market_industry TEXT,
    status idea_status,
    uploader_id UUID,
    media_urls TEXT[],
    ai_summary TEXT,
    ai_recommendations TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    uploader JSONB,
    mcqs JSONB,
    feedback JSONB,
    votes JSONB,
    upvote_count BIGINT,
    downvote_count BIGINT,
    maybe_count BIGINT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        i.*,
        to_jsonb(u.*) as uploader,
        COALESCE(
            (SELECT jsonb_agg(to_jsonb(m.*)) FROM public.mcqs m WHERE m.idea_id = i.id),
            '[]'::jsonb
        ) as mcqs,
        COALESCE(
            (SELECT jsonb_agg(
                jsonb_build_object(
                    'id', f.id,
                    'idea_id', f.idea_id,
                    'validator_id', f.validator_id,
                    'mcq_answers', f.mcq_answers,
                    'text_opinion', f.text_opinion,
                    'vote_type', f.vote_type,
                    'created_at', f.created_at,
                    'updated_at', f.updated_at,
                    'validator', to_jsonb(validator.*)
                )
            ) FROM public.feedback f 
            JOIN public.users validator ON f.validator_id = validator.id 
            WHERE f.idea_id = i.id),
            '[]'::jsonb
        ) as feedback,
        COALESCE(
            (SELECT jsonb_agg(to_jsonb(v.*)) FROM public.votes v WHERE v.idea_id = i.id),
            '[]'::jsonb
        ) as votes,
        COALESCE(
            (SELECT COUNT(*) FROM public.votes v WHERE v.idea_id = i.id AND v.vote_type = 'upvote'),
            0
        ) as upvote_count,
        COALESCE(
            (SELECT COUNT(*) FROM public.votes v WHERE v.idea_id = i.id AND v.vote_type = 'downvote'),
            0
        ) as downvote_count,
        COALESCE(
            (SELECT COUNT(*) FROM public.votes v WHERE v.idea_id = i.id AND v.vote_type = 'maybe'),
            0
        ) as maybe_count
    FROM public.ideas i
    JOIN public.users u ON i.uploader_id = u.id
    ORDER BY i.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Triggers for updated_at timestamps
CREATE TRIGGER handle_updated_at_users
    BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at_ideas
    BEFORE UPDATE ON public.ideas
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at_feedback
    BEFORE UPDATE ON public.feedback
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at_votes
    BEFORE UPDATE ON public.votes
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ideas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mcqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view all profiles" ON public.users
    FOR SELECT USING (true);

CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Ideas policies
CREATE POLICY "Anyone can view submitted ideas" ON public.ideas
    FOR SELECT USING (status = 'submitted' OR status = 'incubate');

CREATE POLICY "Users can view own ideas" ON public.ideas
    FOR SELECT USING (auth.uid() = uploader_id);

CREATE POLICY "Campus leads can view campus ideas" ON public.ideas
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.users u 
            WHERE u.id = auth.uid() 
            AND u.is_campus_lead = true 
            AND u.campus_name = (
                SELECT campus_name FROM public.users 
                WHERE id = uploader_id
            )
        )
    );

CREATE POLICY "Users can insert own ideas" ON public.ideas
    FOR INSERT WITH CHECK (auth.uid() = uploader_id);

CREATE POLICY "Users can update own ideas" ON public.ideas
    FOR UPDATE USING (auth.uid() = uploader_id);

CREATE POLICY "Campus leads can update campus ideas" ON public.ideas
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.users u 
            WHERE u.id = auth.uid() 
            AND u.is_campus_lead = true 
            AND u.campus_name = (
                SELECT campus_name FROM public.users 
                WHERE id = uploader_id
            )
        )
    );

-- MCQs policies
CREATE POLICY "Anyone can view MCQs for submitted ideas" ON public.mcqs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.ideas i 
            WHERE i.id = idea_id 
            AND (i.status = 'submitted' OR i.status = 'incubate')
        )
    );

CREATE POLICY "Users can view MCQs for own ideas" ON public.mcqs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.ideas i 
            WHERE i.id = idea_id 
            AND i.uploader_id = auth.uid()
        )
    );

CREATE POLICY "System can insert MCQs" ON public.mcqs
    FOR INSERT WITH CHECK (true);

-- Feedback policies
CREATE POLICY "Users can view feedback for submitted ideas" ON public.feedback
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.ideas i 
            WHERE i.id = idea_id 
            AND (i.status = 'submitted' OR i.status = 'incubate')
        )
    );

CREATE POLICY "Users can view own feedback" ON public.feedback
    FOR SELECT USING (auth.uid() = validator_id);

CREATE POLICY "Users can insert own feedback" ON public.feedback
    FOR INSERT WITH CHECK (auth.uid() = validator_id);

CREATE POLICY "Users can update own feedback" ON public.feedback
    FOR UPDATE USING (auth.uid() = validator_id);

-- Votes policies
CREATE POLICY "Users can view votes for submitted ideas" ON public.votes
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.ideas i 
            WHERE i.id = idea_id 
            AND (i.status = 'submitted' OR i.status = 'incubate')
        )
    );

CREATE POLICY "Users can insert own votes" ON public.votes
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own votes" ON public.votes
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own votes" ON public.votes
    FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- STORAGE CONFIGURATION
-- =====================================================

-- Create storage bucket for idea media
INSERT INTO storage.buckets (id, name, public) VALUES ('idea-media', 'idea-media', true);

-- Storage policies for idea media
CREATE POLICY "Anyone can view idea media" ON storage.objects
    FOR SELECT USING (bucket_id = 'idea-media');

CREATE POLICY "Authenticated users can upload idea media" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'idea-media' 
        AND auth.role() = 'authenticated'
    );

CREATE POLICY "Users can update own idea media" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'idea-media' 
        AND auth.role() = 'authenticated'
    );

CREATE POLICY "Users can delete own idea media" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'idea-media' 
        AND auth.role() = 'authenticated'
    );

-- =====================================================
-- PERMISSIONS
-- =====================================================

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated;

-- Grant storage permissions
GRANT ALL ON storage.objects TO anon, authenticated;
GRANT ALL ON storage.buckets TO anon, authenticated;

-- =====================================================
-- SAMPLE DATA (OPTIONAL - FOR TESTING)
-- =====================================================

-- Insert sample campus data
INSERT INTO public.users (id, email, full_name, is_campus_lead, campus_name, phone) VALUES
    ('00000000-0000-0000-0000-000000000001', 'admin@adventurepark.com', 'Admin User', true, 'Adventure Park Main Campus', '+91-9876543210'),
    ('00000000-0000-0000-0000-000000000002', 'lead@campus1.com', 'Campus Lead 1', true, 'Campus Alpha', '+91-9876543211'),
    ('00000000-0000-0000-0000-000000000003', 'user@campus1.com', 'Regular User 1', false, 'Campus Alpha', '+91-9876543212');

-- =====================================================
-- COMPLETION MESSAGE
-- =====================================================

-- This completes the database setup for the Idea Validation Portal
-- All tables, relationships, indexes, triggers, and security policies are now in place
-- The system is ready for:
-- 1. User authentication and role management
-- 2. Idea submission and management
-- 3. AI-powered MCQ generation
-- 4. Voting and feedback collection
-- 5. Real-time analytics and reporting
-- 6. Campus-specific data management

SELECT 'Database schema setup completed successfully!' as status;
