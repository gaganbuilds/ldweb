import { supabase } from '../admin/services/supabase';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export function computeProfileCompletion(profile) {
  if (!profile) return { percent: 0, missing: ['Full Name', 'Phone', 'Institution / Company', 'Learning Goal', 'Profile Photo'] };

  const checks = [
    { label: 'Full Name', filled: Boolean(profile.full_name && profile.full_name.trim()) },
    { label: 'Email', filled: Boolean(profile.email && profile.email.trim()) },
    { label: 'Mobile Number', filled: Boolean(profile.phone && profile.phone.trim()) },
    { label: 'Institution / Company', filled: Boolean(profile.college_or_company && profile.college_or_company.trim()) },
    { label: 'Learning Goal', filled: Boolean(profile.learning_goal && profile.learning_goal.trim()) },
    { label: 'Profile Photo', filled: Boolean(profile.avatar_url && profile.avatar_url.trim()) },
  ];

  const completed = checks.filter((c) => c.filled).length;
  const percent = Math.round((completed / checks.length) * 100);
  const missing = checks.filter((c) => !c.filled).map((c) => c.label);

  return { percent, missing };
}

export const studentService = {
  async updateProfile(userId, updates) {
    const allowed = {
      full_name: updates.full_name?.trim() || '',
      phone: updates.phone?.trim() || null,
      college_or_company: updates.college_or_company?.trim() || null,
      learning_goal: updates.learning_goal?.trim() || null,
      bio: updates.bio?.trim() || null,
    };

    if (updates.avatar_url !== undefined) {
      allowed.avatar_url = updates.avatar_url;
    }
    if (updates.notification_preferences !== undefined) {
      allowed.notification_preferences = updates.notification_preferences;
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(allowed)
      .eq('id', userId)
      .select('*')
      .single();

    return { data, error };
  },

  async uploadAvatar(userId, file) {
    if (!file) return { url: null, error: new Error('No file selected.') };
    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      return { url: null, error: new Error('Please upload a PNG, JPG, or WebP image.') };
    }
    if (file.size > MAX_AVATAR_BYTES) {
      return { url: null, error: new Error('Image size must be 2 MB or less.') };
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      return { url: null, error: uploadError };
    }

    const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
    return { url: data?.publicUrl || null, error: null };
  },

  async getEnrollments(userId) {
    if (!userId) return { data: [], error: null };
    const { data, error } = await supabase
      .from('student_enrollments')
      .select('*')
      .eq('user_id', userId)
      .order('last_accessed_at', { ascending: false });

    if (error) {
      // Gracefully return empty if table hasn't been created yet
      return { data: [], error };
    }
    return { data: data || [], error: null };
  },

  async getCertificatesByEmail(email) {
    if (!email) return { data: [], error: null };
    const { data, error } = await supabase
      .from('certificates')
      .select('*')
      .ilike('student_email', email.trim())
      .order('created_at', { ascending: false });

    if (error) {
      return { data: [], error };
    }
    return { data: data || [], error: null };
  },

  async getPublishedAnnouncements() {
    const { data, error } = await supabase
      .from('platform_announcements')
      .select('*')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) {
      return { data: [], error };
    }
    return { data: data || [], error: null };
  },

  // Admin Student Management methods
  async getStudents({ search = '', status = '' } = {}) {
    let query = supabase
      .from('profiles')
      .select('*')
      .neq('role', 'admin')
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }
    if (search && search.trim()) {
      const term = search.trim().replace(/,/g, ' ');
      query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
    }

    const { data, error } = await query;
    return { data: data || [], error };
  },

  async setStudentStatus(studentId, nextStatus) {
    const { data, error } = await supabase
      .from('profiles')
      .update({ status: nextStatus })
      .eq('id', studentId)
      .select('*')
      .single();

    return { data, error };
  },
};
