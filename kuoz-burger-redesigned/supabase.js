/**
 * KUOZ BURGER - SUPABASE CONFIGURATION
 * Database connection and helper functions
 */

// Supabase Configuration
// Replace these with your actual Supabase credentials
const SUPABASE_URL = https://xlabjympjsfgojmjbspo.supabase.co;
const SUPABASE_ANON_KEY = sb_publishable_nyOB8H-MVCZCOHmHZ-2g3g_uS0Q6qEZ;

// Initialize Supabase client
let supabaseClient = null;

try {
    if (typeof supabase !== 'undefined') {
        supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        console.log('Supabase connected successfully');
    }
} catch (error) {
    console.warn('Supabase not available, using local data:', error);
}

// ============================================
// DATABASE SCHEMA (Run this in Supabase SQL Editor)
// ============================================
/*
-- Products Table
CREATE TABLE products (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    category VARCHAR(50) NOT NULL,
    name_ar VARCHAR(255) NOT NULL,
    name_en VARCHAR(255) NOT NULL,
    description TEXT,
    ingredients TEXT[],
    price INTEGER NOT NULL,
    image TEXT,
    badge VARCHAR(100),
    is_offer BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Categories Table
CREATE TABLE categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    slug VARCHAR(50) UNIQUE NOT NULL,
    name_ar VARCHAR(100) NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    icon VARCHAR(50),
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true
);

-- Admin Users Table
CREATE TABLE admin_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'admin',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Settings Table
CREATE TABLE settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default categories
INSERT INTO categories (slug, name_ar, name_en, icon, sort_order) VALUES
('burger', 'بركر', 'Burger', '🍔', 1),
('pizza', 'بيتزا', 'Pizza', '🍕', 2),
('sandwich', 'ساندويش', 'Sandwich', '🥪', 3),
('rizo', 'ريزو', 'Rizo', '🍚', 4),
('zinger', 'زنكر', 'Zinger', '🍗', 5),
('saj', 'صاج', 'Saj', '🌯', 6),
('drinks', 'مشروبات', 'Drinks', '🥤', 7);

-- Enable Row Level Security
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Allow public read" ON products FOR SELECT USING (true);
CREATE POLICY "Allow public read" ON categories FOR SELECT USING (true);

-- Storage bucket for images
INSERT INTO storage.buckets (id, name, public) VALUES ('products', 'products', true);

-- Storage policy
CREATE POLICY "Allow public read" ON storage.objects FOR SELECT USING (bucket_id = 'products');
*/

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Upload image to Supabase Storage
 */
async function uploadImage(file, path) {
    if (!supabaseClient) return null;

    try {
        const { data, error } = await supabaseClient
            .storage
            .from('products')
            .upload(path, file, {
                cacheControl: '3600',
                upsert: true
            });

        if (error) throw error;

        const { data: { publicUrl } } = supabaseClient
            .storage
            .from('products')
            .getPublicUrl(data.path);

        return publicUrl;
    } catch (error) {
        console.error('Upload error:', error);
        return null;
    }
}

/**
 * Get all products
 */
async function getProducts() {
    if (!supabaseClient) return [];

    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('category', { ascending: true })
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching products:', error);
        return [];
    }

    return data || [];
}

/**
 * Get products by category
 */
async function getProductsByCategory(category) {
    if (!supabaseClient) return [];

    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .eq('category', category)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching products:', error);
        return [];
    }

    return data || [];
}

/**
 * Get offers
 */
async function getOffers() {
    if (!supabaseClient) return [];

    const { data, error } = await supabaseClient
        .from('products')
        .select('*')
        .eq('is_offer', true)
        .eq('is_active', true);

    if (error) {
        console.error('Error fetching offers:', error);
        return [];
    }

    return data || [];
}

/**
 * Admin login
 */
async function adminLogin(email, password) {
    if (!supabaseClient) return { success: false, error: 'Supabase not connected' };

    try {
        // Simple password check (in production, use bcrypt)
        const { data, error } = await supabaseClient
            .from('admin_users')
            .select('*')
            .eq('email', email)
            .single();

        if (error || !data) {
            return { success: false, error: 'Invalid credentials' };
        }

        // Compare password (use bcrypt in production)
        if (data.password_hash !== password) {
            return { success: false, error: 'Invalid credentials' };
        }

        // Store session
        sessionStorage.setItem('kuoz_admin', JSON.stringify({
            id: data.id,
            email: data.email,
            name: data.name,
            role: data.role
        }));

        return { success: true, user: data };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

/**
 * Check admin session
 */
function checkAdminSession() {
    const session = sessionStorage.getItem('kuoz_admin');
    return session ? JSON.parse(session) : null;
}

/**
 * Logout admin
 */
function adminLogout() {
    sessionStorage.removeItem('kuoz_admin');
}

/**
 * Create product (admin only)
 */
async function createProduct(product) {
    if (!supabaseClient) return { success: false, error: 'Supabase not connected' };

    const { data, error } = await supabaseClient
        .from('products')
        .insert([product])
        .select()
        .single();

    if (error) {
        return { success: false, error: error.message };
    }

    return { success: true, data };
}

/**
 * Update product (admin only)
 */
async function updateProduct(id, updates) {
    if (!supabaseClient) return { success: false, error: 'Supabase not connected' };

    const { data, error } = await supabaseClient
        .from('products')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        return { success: false, error: error.message };
    }

    return { success: true, data };
}

/**
 * Delete product (admin only)
 */
async function deleteProduct(id) {
    if (!supabaseClient) return { success: false, error: 'Supabase not connected' };

    const { error } = await supabaseClient
        .from('products')
        .delete()
        .eq('id', id);

    if (error) {
        return { success: false, error: error.message };
    }

    return { success: true };
}

/**
 * Get settings
 */
async function getSettings() {
    if (!supabaseClient) return {};

    const { data, error } = await supabaseClient
        .from('settings')
        .select('*');

    if (error) {
        console.error('Error fetching settings:', error);
        return {};
    }

    const settings = {};
    data.forEach(s => {
        settings[s.key] = s.value;
    });

    return settings;
}

/**
 * Update setting
 */
async function updateSetting(key, value) {
    if (!supabaseClient) return { success: false, error: 'Supabase not connected' };

    const { error } = await supabaseClient
        .from('settings')
        .upsert({ key, value, updated_at: new Date() });

    if (error) {
        return { success: false, error: error.message };
    }

    return { success: true };
}
