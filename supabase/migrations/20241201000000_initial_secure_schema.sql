-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

-- Custom types
CREATE TYPE user_role AS ENUM ('participant', 'commissioner', 'admin');
CREATE TYPE round_status AS ENUM ('setup', 'submissions', 'voting', 'completed');
CREATE TYPE voting_mode AS ENUM ('updown', 'ranked', 'emoji');
CREATE TYPE audit_action AS ENUM (
  'user_created', 'competition_created', 'competition_joined', 
  'round_created', 'round_status_changed', 'submission_created',
  'vote_cast', 'comment_created', 'auth_attempt', 'auth_success'
);

-- Users table (extends auth.users)
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT UNIQUE,
    full_name TEXT,
    avatar_url TEXT,
    preferences JSONB DEFAULT '{"notifications": true, "theme": "dark"}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT username_format CHECK (username ~ '^[a-zA-Z0-9_-]{3,20}$'),
    CONSTRAINT email_format CHECK (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

-- Competitions table
CREATE TABLE public.competitions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    description TEXT,
    commissioner_user_id UUID NOT NULL REFERENCES public.users(id),
    settings JSONB DEFAULT '{
        "reveal_authors": false, 
        "allow_comments": true,
        "max_participants": 50,
        "voting_duration_hours": 48,
        "submission_duration_hours": 72
    }',
    invite_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(8), 'base64url'),
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT name_length CHECK (char_length(name) >= 3 AND char_length(name) <= 100)
);

-- Competition participants mapping
CREATE TABLE public.competition_participants (
    competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
    role user_role NOT NULL DEFAULT 'participant',
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true,
    
    PRIMARY KEY (competition_id, user_id)
);

-- Rounds table
CREATE TABLE public.rounds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    competition_id UUID NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
    round_number INTEGER NOT NULL,
    theme TEXT NOT NULL,
    description TEXT,
    voting_mode voting_mode NOT NULL DEFAULT 'updown',
    voting_config JSONB NOT NULL DEFAULT '{
        "upvotes": 3, "downvotes": 3, "upWeight": 3, "downWeight": -1,
        "maxRank": 3, "points":,
        "emojis": ["🔥", "🌊", "🍄", "🌈", "☘️", "🪷", "🌞", "🌚"]
    }',
    status round_status NOT NULL DEFAULT 'setup',
    submissions_open_at TIMESTAMPTZ,
    submissions_close_at TIMESTAMPTZ,
    voting_open_at TIMESTAMPTZ,
    voting_close_at TIMESTAMPTZ,
    results_calculated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT theme_length CHECK (char_length(theme) >= 3 AND char_length(theme) <= 200),
    CONSTRAINT unique_round_number_per_competition UNIQUE (competition_id, round_number),
    CONSTRAINT valid_schedule CHECK (
        (submissions_open_at IS NULL) OR
        (submissions_close_at IS NULL) OR  
        (submissions_open_at < submissions_close_at)
    )
);

-- Submissions table
CREATE TABLE public.submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id UUID NOT NULL REFERENCES public.rounds(id) ON DELETE CASCADE,
    author_user_id UUID NOT NULL REFERENCES public.users(id),
    title TEXT NOT NULL,
    artist TEXT,
    url TEXT NOT NULL,
    video_id TEXT,
    duration_seconds INTEGER,
    thumbnail_url TEXT,
    metadata JSONB DEFAULT '{}',
    is_valid BOOLEAN DEFAULT true,
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT one_submission_per_user_per_round UNIQUE (round_id, author_user_id),
    CONSTRAINT title_length CHECK (char_length(title) >= 1 AND char_length(title) <= 200),
    CONSTRAINT valid_youtube_url CHECK (
        url ~ '^https?://(www\.)?(youtube\.com/(watch\?v=|embed/)|youtu\.be/)'
    )
);

-- Submission labels for anonymization
CREATE TABLE public.submission_labels (
    round_id UUID NOT NULL REFERENCES public.rounds(id) ON DELETE CASCADE,
    submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
    label TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    
    PRIMARY KEY (round_id, submission_id),
    CONSTRAINT label_format CHECK (label ~ '^Track [A-Z]$'),
    CONSTRAINT unique_label_per_round UNIQUE (round_id, label)
);

-- Votes table with integrity features
CREATE TABLE public.votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id UUID NOT NULL REFERENCES public.rounds(id) ON DELETE CASCADE,
    submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
    voter_user_id UUID NOT NULL REFERENCES public.users(id),
    payload JSONB NOT NULL,
    signature TEXT NOT NULL, -- HMAC signature for integrity
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT unique_vote_per_submission UNIQUE (round_id, voter_user_id, submission_id) 
        DEFERRABLE INITIALLY IMMEDIATE
);

-- Comments table
CREATE TABLE public.comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    round_id UUID NOT NULL REFERENCES public.rounds(id) ON DELETE CASCADE,
    submission_id UUID REFERENCES public.submissions(id) ON DELETE CASCADE,
    parent_comment_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
    commenter_user_id UUID NOT NULL REFERENCES public.users(id),
    content TEXT NOT NULL,
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT comment_length CHECK (char_length(content) >= 1 AND char_length(content) <= 1000)
);

-- Results cache table
CREATE TABLE public.round_results (
    round_id UUID PRIMARY KEY REFERENCES public.rounds(id) ON DELETE CASCADE,
    results JSONB NOT NULL,
    calculated_at TIMESTAMPTZ DEFAULT NOW(),
    calculation_version TEXT DEFAULT '1.0'
);

-- Rate limiting table  
CREATE TABLE public.rate_limits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    identifier TEXT NOT NULL, -- email, phone, IP, user_id
    action TEXT NOT NULL,
    count INTEGER DEFAULT 1,
    window_start TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '1 hour',
    
    CONSTRAINT unique_rate_limit UNIQUE (identifier, action, window_start)
);

-- Comprehensive audit log
CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.users(id),
    session_id TEXT,
    action audit_action NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id UUID,
    old_values JSONB,
    new_values JSONB,
    metadata JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance indexes
CREATE INDEX idx_competitions_commissioner ON public.competitions(commissioner_user_id);
CREATE INDEX idx_competitions_status ON public.competitions(status);
CREATE INDEX idx_competition_participants_user ON public.competition_participants(user_id);
CREATE INDEX idx_competition_participants_active ON public.competition_participants(competition_id) 
    WHERE is_active = true;
CREATE INDEX idx_rounds_competition ON public.rounds(competition_id);
CREATE INDEX idx_rounds_status ON public.rounds(status);
CREATE INDEX idx_submissions_round ON public.submissions(round_id);
CREATE INDEX idx_submissions_author ON public.submissions(author_user_id);
CREATE INDEX idx_submission_labels_round ON public.submission_labels(round_id);
CREATE INDEX idx_votes_round ON public.votes(round_id);
CREATE INDEX idx_votes_voter ON public.votes(voter_user_id);
CREATE INDEX idx_votes_submission ON public.votes(submission_id);
CREATE INDEX idx_comments_round ON public.comments(round_id);
CREATE INDEX idx_comments_submission ON public.comments(submission_id);
CREATE INDEX idx_rate_limits_lookup ON public.rate_limits(identifier, action, expires_at);
CREATE INDEX idx_audit_logs_user ON public.audit_logs(user_id);
CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at);
CREATE INDEX idx_audit_logs_resource ON public.audit_logs(resource_type, resource_id);

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_labels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.round_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Row Level Security Policies

-- Users policies
CREATE POLICY "users_select_own_and_competition_members" ON public.users
    FOR SELECT USING (
        auth.uid() = id OR
        id IN (
            SELECT cp.user_id FROM competition_participants cp
            WHERE cp.competition_id IN (
                SELECT cp2.competition_id FROM competition_participants cp2
                WHERE cp2.user_id = auth.uid() AND cp2.is_active = true
            )
        )
    );

CREATE POLICY "users_update_own" ON public.users
    FOR UPDATE USING (auth.uid() = id);

-- Competitions policies
CREATE POLICY "competitions_select_members" ON public.competitions
    FOR SELECT USING (
        id IN (
            SELECT competition_id FROM competition_participants
            WHERE user_id = auth.uid() AND is_active = true
        )
    );

CREATE POLICY "competitions_insert_own" ON public.competitions
    FOR INSERT WITH CHECK (auth.uid() = commissioner_user_id);

CREATE POLICY "competitions_update_commissioner" ON public.competitions
    FOR UPDATE USING (auth.uid() = commissioner_user_id);

-- Competition participants policies
CREATE POLICY "participants_select_competition_members" ON public.competition_participants
    FOR SELECT USING (
        competition_id IN (
            SELECT competition_id FROM competition_participants
            WHERE user_id = auth.uid() AND is_active = true
        )
    );

CREATE POLICY "participants_insert_join" ON public.competition_participants
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Rounds policies
CREATE POLICY "rounds_select_competition_members" ON public.rounds
    FOR SELECT USING (
        competition_id IN (
            SELECT competition_id FROM competition_participants
            WHERE user_id = auth.uid() AND is_active = true
        )
    );

CREATE POLICY "rounds_insert_commissioner" ON public.rounds
    FOR INSERT WITH CHECK (
        competition_id IN (
            SELECT c.id FROM competitions c
            WHERE c.commissioner_user_id = auth.uid()
        )
    );

CREATE POLICY "rounds_update_commissioner" ON public.rounds
    FOR UPDATE USING (
        competition_id IN (
            SELECT c.id FROM competitions c
            WHERE c.commissioner_user_id = auth.uid()
        )
    );

-- Submissions policies - COMPLEX PRIVACY LOGIC
CREATE POLICY "submissions_select_privacy_aware" ON public.submissions
    FOR SELECT USING (
        -- Always see own submissions
        author_user_id = auth.uid() OR
        -- Competition members can see based on round status
        (
            round_id IN (
                SELECT r.id FROM rounds r
                JOIN competition_participants cp ON cp.competition_id = r.competition_id
                WHERE cp.user_id = auth.uid() AND cp.is_active = true
            ) AND
            -- Status-based visibility
            (
                -- During voting and completed: all members see submissions
                (SELECT status FROM rounds WHERE id = round_id) IN ('voting', 'completed') OR
                -- During submissions: commissioners see all (authors masked via view)
                (
                    (SELECT status FROM rounds WHERE id = round_id) = 'submissions' AND
                    EXISTS (
                        SELECT 1 FROM rounds r2
                        JOIN competitions c ON c.id = r2.competition_id
                        WHERE r2.id = round_id AND c.commissioner_user_id = auth.uid()
                    )
                )
            )
        )
    );

CREATE POLICY "submissions_insert_participant" ON public.submissions
    FOR INSERT WITH CHECK (
        auth.uid() = author_user_id AND
        round_id IN (
            SELECT r.id FROM rounds r
            JOIN competition_participants cp ON cp.competition_id = r.competition_id
            WHERE cp.user_id = auth.uid() AND cp.is_active = true AND r.status = 'submissions'
        )
    );

CREATE POLICY "submissions_update_own" ON public.submissions
    FOR UPDATE USING (
        auth.uid() = author_user_id AND
        round_id IN (
            SELECT r.id FROM rounds r
            WHERE r.status = 'submissions'
        )
    );

-- Submission labels policies
CREATE POLICY "labels_select_competition_members" ON public.submission_labels
    FOR SELECT USING (
        round_id IN (
            SELECT r.id FROM rounds r
            JOIN competition_participants cp ON cp.competition_id = r.competition_id
            WHERE cp.user_id = auth.uid() AND cp.is_active = true
        )
    );

-- Votes policies
CREATE POLICY "votes_select_competition_members" ON public.votes
    FOR SELECT USING (
        round_id IN (
            SELECT r.id FROM rounds r
            JOIN competition_participants cp ON cp.competition_id = r.competition_id
            WHERE cp.user_id = auth.uid() AND cp.is_active = true 
                AND r.status IN ('voting', 'completed')
        )
    );

CREATE POLICY "votes_insert_participant" ON public.votes
    FOR INSERT WITH CHECK (
        auth.uid() = voter_user_id AND
        round_id IN (
            SELECT r.id FROM rounds r
            JOIN competition_participants cp ON cp.competition_id = r.competition_id
            WHERE cp.user_id = auth.uid() AND cp.is_active = true AND r.status = 'voting'
        ) AND
        -- Can't vote on own submission
        submission_id NOT IN (
            SELECT s.id FROM submissions s WHERE s.author_user_id = auth.uid()
        )
    );

CREATE POLICY "votes_update_own" ON public.votes
    FOR UPDATE USING (
        auth.uid() = voter_user_id AND
        round_id IN (
            SELECT r.id FROM rounds r
            WHERE r.status = 'voting'
        )
    );

-- Comments policies
CREATE POLICY "comments_select_competition_members" ON public.comments
    FOR SELECT USING (
        round_id IN (
            SELECT r.id FROM rounds r
            JOIN competition_participants cp ON cp.competition_id = r.competition_id
            WHERE cp.user_id = auth.uid() AND cp.is_active = true
        )
    );

CREATE POLICY "comments_insert_participant" ON public.comments
    FOR INSERT WITH CHECK (
        auth.uid() = commenter_user_id AND
        round_id IN (
            SELECT r.id FROM rounds r
            JOIN competition_participants cp ON cp.competition_id = r.competition_id
            WHERE cp.user_id = auth.uid() AND cp.is_active = true
        )
    );

CREATE POLICY "comments_update_own" ON public.comments
    FOR UPDATE USING (auth.uid() = commenter_user_id);

-- Round results policies
CREATE POLICY "results_select_competition_members" ON public.round_results
    FOR SELECT USING (
        round_id IN (
            SELECT r.id FROM rounds r
            JOIN competition_participants cp ON cp.competition_id = r.competition_id
            WHERE cp.user_id = auth.uid() AND cp.is_active = true
        )
    );

-- Rate limits policies (service role only)
CREATE POLICY "rate_limits_service_role" ON public.rate_limits
    FOR ALL USING (auth.jwt() ->> 'role' = 'service_role');

-- Audit logs policies
CREATE POLICY "audit_logs_select_own_and_admin" ON public.audit_logs
    FOR SELECT USING (
        auth.uid() = user_id OR
        EXISTS (
            SELECT 1 FROM users u WHERE u.id = auth.uid() 
            AND u.preferences->>'role' = 'admin'
        )
    );

-- Privacy-aware views

-- Main submissions view with privacy masking
CREATE VIEW public.v_submissions_masked AS
SELECT 
    s.id,
    s.round_id,
    s.title,
    s.artist,
    s.url,
    s.video_id,
    s.duration_seconds,
    s.thumbnail_url,
    s.metadata,
    s.submitted_at,
    r.status as round_status,
    r.competition_id,
    -- Privacy-aware author display
    CASE 
        -- Own submissions: show "You"
        WHEN s.author_user_id = auth.uid() THEN 'You'
        -- Voting/completed phase: show label
        WHEN r.status IN ('voting', 'completed') THEN COALESCE(sl.label, 'Track ?')
        -- Submissions phase + commissioner: show "Anonymous"
        WHEN r.status = 'submissions' AND c.commissioner_user_id = auth.uid() THEN 'Anonymous'
        -- Completed + reveal setting: show actual author
        WHEN r.status = 'completed' AND (
            c.settings->>'reveal_authors' = 'true' OR 
            c.commissioner_user_id = auth.uid()
        ) THEN COALESCE(u.full_name, u.username)
        ELSE NULL
    END as author_display,
    -- Only reveal actual user_id in specific cases
    CASE 
        WHEN s.author_user_id = auth.uid() THEN s.author_user_id
        WHEN r.status = 'completed' AND c.commissioner_user_id = auth.uid() THEN s.author_user_id
        WHEN r.status = 'completed' AND c.settings->>'reveal_authors' = 'true' THEN s.author_user_id
        ELSE NULL
    END as author_user_id,
    -- Label for sorting/reference
    sl.label,
    sl.sort_order
FROM submissions s
JOIN rounds r ON r.id = s.round_id
JOIN competitions c ON c.id = r.competition_id
LEFT JOIN submission_labels sl ON sl.submission_id = s.id
LEFT JOIN users u ON u.id = s.author_user_id
WHERE s.is_valid = true;

-- Competition overview view
CREATE VIEW public.v_competition_overview AS
SELECT 
    c.id,
    c.name,
    c.description,
    c.settings,
    c.invite_code,
    c.status,
    c.created_at,
    c.updated_at,
    u.username as commissioner_username,
    u.full_name as commissioner_name,
    (
        SELECT COUNT(*) FROM competition_participants cp 
        WHERE cp.competition_id = c.id AND cp.is_active = true
    ) as participant_count,
    (
        SELECT COUNT(*) FROM rounds r WHERE r.competition_id = c.id
    ) as round_count,
    (
        SELECT COUNT(*) FROM rounds r 
        WHERE r.competition_id = c.id AND r.status = 'completed'
    ) as completed_rounds,
    -- Current user's role
    cp.role as user_role
FROM competitions c
JOIN users u ON u.id = c.commissioner_user_id  
JOIN competition_participants cp ON cp.competition_id = c.id AND cp.user_id = auth.uid()
WHERE cp.is_active = true;

-- Utility Functions

-- Generate submission labels when round enters voting
CREATE OR REPLACE FUNCTION generate_submission_labels(round_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    submission_record RECORD;
    label_counter INTEGER := 0;
    label_char CHAR(1);
    labels_created INTEGER := 0;
BEGIN
    -- Clear existing labels
    DELETE FROM submission_labels WHERE round_id = round_uuid;
    
    -- Generate new labels in random order for fairness
    FOR submission_record IN 
        SELECT id FROM submissions 
        WHERE round_id = round_uuid AND is_valid = true
        ORDER BY RANDOM()
    LOOP
        label_char := CHR(65 + label_counter); -- A, B, C, etc.
        
        INSERT INTO submission_labels (round_id, submission_id, label, sort_order)
        VALUES (round_uuid, submission_record.id, 'Track ' || label_char, label_counter);
        
        label_counter := label_counter + 1;
        labels_created := labels_created + 1;
        
        -- Handle more than 26 submissions
        IF label_counter > 25 THEN
            RAISE WARNING 'More than 26 submissions in round %, some may not have labels', round_uuid;
            EXIT;
        END IF;
    END LOOP;
    
    RETURN labels_created;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Safely transition round status with validation
CREATE OR REPLACE FUNCTION transition_round_status(
    round_uuid UUID, 
    new_status round_status,
    user_uuid UUID DEFAULT auth.uid()
) RETURNS BOOLEAN AS $$
DECLARE
    current_round RECORD;
    can_transition BOOLEAN := false;
BEGIN
    -- Get current round info
    SELECT * INTO current_round FROM rounds WHERE id = round_uuid;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Round not found';
    END IF;
    
    -- Verify user is commissioner
    IF NOT EXISTS (
        SELECT 1 FROM competitions c 
        WHERE c.id = current_round.competition_id 
        AND c.commissioner_user_id = user_uuid
    ) THEN
        RAISE EXCEPTION 'Only commissioners can change round status';
    END IF;
    
    -- Validate transition logic
    CASE current_round.status
        WHEN 'setup' THEN
            can_transition := new_status = 'submissions';
        WHEN 'submissions' THEN  
            can_transition := new_status IN ('voting', 'setup');
        WHEN 'voting' THEN
            can_transition := new_status = 'completed';
        WHEN 'completed' THEN
            can_transition := false; -- No transitions from completed
        ELSE
            can_transition := false;
    END CASE;
    
    IF NOT can_transition THEN
        RAISE EXCEPTION 'Invalid status transition from % to %', current_round.status, new_status;
    END IF;
    
    -- Perform status-specific actions
    IF new_status = 'voting' THEN
        -- Generate anonymous labels
        PERFORM generate_submission_labels(round_uuid);
        
        -- Set voting schedule if not set
        IF current_round.voting_open_at IS NULL THEN
            UPDATE rounds SET 
                voting_open_at = NOW(),
                voting_close_at = NOW() + INTERVAL '48 hours'
            WHERE id = round_uuid;
        END IF;
    END IF;
    
    -- Update status
    UPDATE rounds 
    SET 
        status = new_status,
        updated_at = NOW(),
        results_calculated_at = CASE WHEN new_status = 'completed' THEN NOW() ELSE results_calculated_at END
    WHERE id = round_uuid;
    
    -- Log the transition
    INSERT INTO audit_logs (
        user_id, action, resource_type, resource_id, 
        old_values, new_values, metadata
    ) VALUES (
        user_uuid, 
        'round_status_changed',
        'round',
        round_uuid,
        jsonb_build_object('status', current_round.status),
        jsonb_build_object('status', new_status),
        jsonb_build_object('transition', current_round.status || ' -> ' || new_status)
    );
    
    RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Calculate round results
CREATE OR REPLACE FUNCTION calculate_round_results(round_uuid UUID)
RETURNS JSONB AS $$
DECLARE
    round_info RECORD;
    submission_record RECORD;
    vote_record RECORD;
    results JSONB := '[]'::jsonb;
    submission_result JSONB;
    total_points INTEGER;
    vote_breakdown JSONB;
BEGIN
    -- Get round info
    SELECT * INTO round_info FROM rounds WHERE id = round_uuid;
    
    IF NOT FOUND OR round_info.status != 'completed' THEN
        RAISE EXCEPTION 'Round not found or not completed';
    END IF;
    
    -- Calculate results for each submission
    FOR submission_record IN 
        SELECT s.*, sl.label, u.username, u.full_name
        FROM submissions s
        LEFT JOIN submission_labels sl ON sl.submission_id = s.id
        LEFT JOIN users u ON u.id = s.author_user_id
        WHERE s.round_id = round_uuid AND s.is_valid = true
        ORDER BY s.submitted_at
    LOOP
        total_points := 0;
        vote_breakdown := '{}'::jsonb;
        
        -- Calculate based on voting mode
        CASE round_info.voting_mode
            WHEN 'updown' THEN
                -- Count upvotes and downvotes
                SELECT 
                    COALESCE(SUM(CASE WHEN v.payload->>'type' = 'up' THEN 1 ELSE 0 END), 0) as upvotes,
                    COALESCE(SUM(CASE WHEN v.payload->>'type' = 'down' THEN 1 ELSE 0 END), 0) as downvotes
                INTO vote_record
                FROM votes v WHERE v.submission_id = submission_record.id;
                
                total_points := 
                    vote_record.upvotes * (round_info.voting_config->>'upWeight')::integer +
                    vote_record.downvotes * (round_info.voting_config->>'downWeight')::integer;
                
                vote_breakdown := jsonb_build_object(
                    'upvotes', vote_record.upvotes,
                    'downvotes', vote_record.downvotes
                );
                
            WHEN 'ranked' THEN
                -- Count ranked votes
                SELECT 
                    COALESCE(SUM(CASE WHEN (v.payload->>'rank')::integer = 1 THEN 1 ELSE 0 END), 0) as first_place,
                    COALESCE(SUM(CASE WHEN (v.payload->>'rank')::integer = 2 THEN 1 ELSE 0 END), 0) as second_place,
                    COALESCE(SUM(CASE WHEN (v.payload->>'rank')::integer = 3 THEN 1 ELSE 0 END), 0) as third_place
                INTO vote_record
                FROM votes v WHERE v.submission_id = submission_record.id;
                
                total_points := 
                    vote_record.first_place * ((round_info.voting_config->'points'->>0)::integer) +
                    vote_record.second_place * ((round_info.voting_config->'points'->>1)::integer) +
                    vote_record.third_place * ((round_info.voting_config->'points'->>2)::integer);
                
                vote_breakdown := jsonb_build_object(
                    'first_place', vote_record.first_place,
                    'second_place', vote_record.second_place,
                    'third_place', vote_record.third_place
                );
                
            WHEN 'emoji' THEN
                -- Count emoji reactions
                WITH emoji_counts AS (
                    SELECT 
                        emoji,
                        COUNT(*) as count
                    FROM votes v,
                    jsonb_array_elements_text(v.payload->'emojis') AS emoji
                    WHERE v.submission_id = submission_record.id
                    GROUP BY emoji
                )
                SELECT 
                    COALESCE(SUM(count), 0) as total_emojis,
                    jsonb_object_agg(emoji, count) as emoji_breakdown
                INTO vote_record
                FROM emoji_counts;
                
                total_points := COALESCE(vote_record.total_emojis, 0);
                vote_breakdown := COALESCE(vote_record.emoji_breakdown, '{}'::jsonb);
        END CASE;
        
        -- Build submission result
        submission_result := jsonb_build_object(
            'submission_id', submission_record.id,
            'title', submission_record.title,
            'artist', submission_record.artist,
            'url', submission_record.url,
            'video_id', submission_record.video_id,
            'label', submission_record.label,
            'author_username', submission_record.username,
            'author_name', submission_record.full_name,
            'total_points', total_points,
            'vote_breakdown', vote_breakdown,
            'submitted_at', submission_record.submitted_at
        );
        
        results := results || submission_result;
    END LOOP;
    
    -- Sort by points (descending) and add rankings
    WITH sorted_results AS (
        SELECT 
            *,
            RANK() OVER (ORDER BY (value->>'total_points')::integer DESC) as rank
        FROM jsonb_array_elements(results)
    )
    SELECT jsonb_agg(
        value || jsonb_build_object('rank', rank)
        ORDER BY rank
    ) INTO results
    FROM sorted_results;
    
    -- Cache results
    INSERT INTO round_results (round_id, results) 
    VALUES (round_uuid, results)
    ON CONFLICT (round_id) 
    DO UPDATE SET results = EXCLUDED.results, calculated_at = NOW();
    
    RETURN results;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger functions

-- Auto-update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Audit trigger function
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO audit_logs (
        user_id, 
        action, 
        resource_type, 
        resource_id,
        old_values,
        new_values,
        metadata
    ) VALUES (
        auth.uid(),
        TG_OP || '_' || TG_TABLE_NAME,
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
        CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END,
        jsonb_build_object(
            'operation', TG_OP,
            'table', TG_TABLE_NAME,
            'timestamp', NOW()
        )
    );
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers

-- Update timestamps
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_competitions_updated_at BEFORE UPDATE ON public.competitions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_rounds_updated_at BEFORE UPDATE ON public.rounds
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_votes_updated_at BEFORE UPDATE ON public.votes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON public.comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Audit triggers for sensitive tables
CREATE TRIGGER audit_competitions AFTER INSERT OR UPDATE OR DELETE ON public.competitions
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
CREATE TRIGGER audit_rounds AFTER INSERT OR UPDATE OR DELETE ON public.rounds
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
CREATE TRIGGER audit_submissions AFTER INSERT OR UPDATE OR DELETE ON public.submissions
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
CREATE TRIGGER audit_votes AFTER INSERT OR UPDATE OR DELETE ON public.votes
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

-- Auto-create commissioner as participant
CREATE OR REPLACE FUNCTION auto_add_commissioner_participant()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO competition_participants (competition_id, user_id, role)
    VALUES (NEW.id, NEW.commissioner_user_id, 'commissioner');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_add_commissioner AFTER INSERT ON public.competitions
    FOR EACH ROW EXECUTE FUNCTION auto_add_commissioner_participant();

-- Clean up expired rate limits
CREATE OR REPLACE FUNCTION cleanup_expired_rate_limits()
RETURNS void AS $$
BEGIN
    DELETE FROM rate_limits WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- Insert sample data for development
INSERT INTO auth.users (id, email) VALUES 
    ('00000000-0000-0000-0000-000000000001', 'admin@test.com')
ON CONFLICT DO NOTHING;

INSERT INTO public.users (id, username, email, full_name) VALUES 
    ('00000000-0000-0000-0000-000000000001', 'admin', 'admin@test.com', 'System Admin')
ON CONFLICT DO NOTHING;