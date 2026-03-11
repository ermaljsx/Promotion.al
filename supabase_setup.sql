-- Create "stores" table
CREATE TABLE IF NOT EXISTS public.stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    logo_url TEXT,
    category TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Create "deals" table
CREATE TABLE IF NOT EXISTS public.deals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    subtitle TEXT,
    image_url TEXT,
    deal_link TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    expires_at TIMESTAMPTZ
);

-- Setup Row Level Security (RLS)
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;

-- Allow public read access to stores
CREATE POLICY "Allow public read-only access to stores"
    ON public.stores FOR SELECT
    USING (true);

-- Allow public read access to deals
CREATE POLICY "Allow public read-only access to deals"
    ON public.deals FOR SELECT
    USING (true);

-- Allow authenticated (service role) to insert/update/delete stores and deals
CREATE POLICY "Allow service role all access to stores"
    ON public.stores USING (true) WITH CHECK (true);

CREATE POLICY "Allow service role all access to deals"
    ON public.deals USING (true) WITH CHECK (true);

-- Create function to delete old deals
CREATE OR REPLACE FUNCTION delete_old_deals()
RETURNS void AS $$
BEGIN
    DELETE FROM public.deals WHERE created_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;

-- To run this function automatically, you can setup a pg_cron job in Supabase SQL Editor:
-- SELECT cron.schedule('delete-old-deals-job', '0 0 * * *', 'SELECT delete_old_deals()');

-- Insert initial target stores
INSERT INTO public.stores (name, url, category)
VALUES
    ('Neptun', 'https://neptun.al/', 'Electronics'),
    ('Nova Home', 'https://novahome.al/', 'Home & Furniture'),
    ('Globe', 'https://www.globe.al/', 'Electronics'),
    ('Gotech', 'https://www.gotech.al/', 'Electronics')
ON CONFLICT DO NOTHING;
