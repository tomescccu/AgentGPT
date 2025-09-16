-- Enable Row Level Security
ALTER DATABASE postgres SET "app.jwt_secret" TO 'your-jwt-secret';

-- Create profiles table
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE,
  email TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  plan_type TEXT DEFAULT 'free' CHECK (plan_type IN ('free', 'tier1', 'tier2', 'tier3')),
  slots_used INTEGER DEFAULT 0,
  max_slots INTEGER DEFAULT 4,
  deletes_used_this_month INTEGER DEFAULT 0,
  max_deletes_per_month INTEGER DEFAULT 1,
  last_delete_reset TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
  PRIMARY KEY (id)
);

-- Create audiobooks table
CREATE TABLE audiobooks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'docx', 'txt', 'epub')),
  language TEXT NOT NULL DEFAULT 'en',
  audio_url TEXT,
  duration INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  last_position INTEGER DEFAULT 0,
  is_processing BOOLEAN DEFAULT false,
  processing_error TEXT
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE audiobooks ENABLE ROW LEVEL SECURITY;

-- Create policies for profiles
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Create policies for audiobooks
CREATE POLICY "Users can view own audiobooks" ON audiobooks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own audiobooks" ON audiobooks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own audiobooks" ON audiobooks FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own audiobooks" ON audiobooks FOR DELETE USING (auth.uid() = user_id);

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user registration
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update slots count
CREATE OR REPLACE FUNCTION update_slots_count()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE profiles 
    SET slots_used = slots_used + 1 
    WHERE id = NEW.user_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE profiles 
    SET slots_used = slots_used - 1 
    WHERE id = OLD.user_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers for slot management
CREATE TRIGGER audiobook_insert_trigger
  AFTER INSERT ON audiobooks
  FOR EACH ROW EXECUTE FUNCTION update_slots_count();

CREATE TRIGGER audiobook_delete_trigger
  AFTER DELETE ON audiobooks
  FOR EACH ROW EXECUTE FUNCTION update_slots_count();

-- Create storage bucket for audio files
INSERT INTO storage.buckets (id, name, public) VALUES ('audiobooks', 'audiobooks', false);

-- Create storage policies
CREATE POLICY "Users can upload their own audiobooks" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'audiobooks' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can view their own audiobooks" ON storage.objects FOR SELECT USING (bucket_id = 'audiobooks' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete their own audiobooks" ON storage.objects FOR DELETE USING (bucket_id = 'audiobooks' AND auth.uid()::text = (storage.foldername(name))[1]);