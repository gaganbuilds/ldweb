import { supabase } from '../admin/services/supabase';
import { submitCentralizedEnquiry } from '../admin/services/formManagementService';

export const ENQUIRY_STATUSES = [
  'new',
  'reviewing',
  'contacted',
  'interested',
  'not_interested',
  'converted',
  'closed',
];

export const ENQUIRY_STATUS_META = {
  new: { label: 'New', bg: '#dbeafe', color: '#1d4ed8' },
  reviewing: { label: 'Reviewing', bg: '#fef3c7', color: '#b45309' },
  contacted: { label: 'Contacted', bg: '#e0f2fe', color: '#0369a1' },
  interested: { label: 'Interested', bg: '#ede9fe', color: '#6d28d9' },
  not_interested: { label: 'Not Interested', bg: '#f1f5f9', color: '#475569' },
  converted: { label: 'Converted', bg: '#dcfce7', color: '#15803d' },
  closed: { label: 'Closed', bg: '#f3f4f6', color: '#374151' },
};

export const membershipService = {
  async getPublicPlans() {
    const { data, error } = await supabase
      .from('membership_plans')
      .select('*, plan_courses:membership_plan_courses(course:courses(id, title, slug))')
      .eq('is_active', true)
      .eq('show_on_pricing_page', true)
      .order('display_order', { ascending: true });

    return { data: data || [], error };
  },

  async submitMembershipEnquiry({
    fullName,
    email,
    phone,
    planId,
    billingPreference = 'monthly',
    collegeOrCompany = '',
    message = '',
  }) {
    const { data, error } = await supabase.rpc('submit_membership_enquiry', {
      p_full_name: fullName,
      p_email: email,
      p_phone: phone,
      p_plan_id: planId,
      p_billing_preference: billingPreference,
      p_college_or_company: collegeOrCompany || null,
      p_message: message || null,
    });

    if (!error && data && !data.duplicate) {
      // Non-blocking sync to centralized Form Management CRM
      await submitCentralizedEnquiry({
        formId: 'membership_enquiry',
        formCategory: 'other',
        sourcePage: 'Website / App - Membership Enquiry',
        submitterName: fullName,
        organization: collegeOrCompany || null,
        email,
        phone,
        payload: {
          enquiry_ref: data.enquiry_ref,
          plan_name: data.plan_name_snapshot,
          billing_preference: billingPreference,
          message,
        },
        legacyTable: 'membership_enquiries',
        legacyId: data.id || null,
      });
    }

    return { data, error };
  },

  async getMyMembershipEnquiries() {
    const { data, error } = await supabase.rpc('get_my_membership_enquiries');
    if (error) return { data: [], error };
    return { data: data || [], error: null };
  },

  // Admin Plan Management
  async adminGetPlans() {
    const { data, error } = await supabase
      .from('membership_plans')
      .select('*, plan_courses:membership_plan_courses(course_id)')
      .order('display_order', { ascending: true });
    return { data: data || [], error };
  },

  async adminSavePlan(payload, courseIds = [], existingId = null) {
    let savedPlan;
    if (existingId) {
      const { data, error } = await supabase
        .from('membership_plans')
        .update(payload)
        .eq('id', existingId)
        .select('*')
        .single();
      if (error) return { data: null, error };
      savedPlan = data;
    } else {
      const { data, error } = await supabase
        .from('membership_plans')
        .insert([payload])
        .select('*')
        .single();
      if (error) return { data: null, error };
      savedPlan = data;
    }

    if (savedPlan?.id && payload.course_access_type === 'selected_courses') {
      await supabase.from('membership_plan_courses').delete().eq('plan_id', savedPlan.id);
      if (courseIds.length > 0) {
        await supabase
          .from('membership_plan_courses')
          .insert(courseIds.map((cid) => ({ plan_id: savedPlan.id, course_id: cid })));
      }
    }

    return { data: savedPlan, error: null };
  },

  // Admin Membership Enquiry Management
  async adminGetEnquiries({ search = '', planId = '', status = '', fromDate = '', toDate = '' } = {}) {
    let query = supabase
      .from('membership_enquiries')
      .select('*')
      .order('created_at', { ascending: false });

    if (planId) query = query.eq('plan_id', planId);
    if (status) query = query.eq('status', status);
    if (fromDate) query = query.gte('created_at', `${fromDate}T00:00:00`);
    if (toDate) query = query.lte('created_at', `${toDate}T23:59:59`);
    if (search && search.trim()) {
      const term = search.trim().replace(/,/g, ' ');
      query = query.or(
        `enquiry_ref.ilike.%${term}%,full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`
      );
    }

    const { data, error } = await query;
    return { data: data || [], error };
  },

  async adminGetEnquiryHistory(enquiryId) {
    const { data, error } = await supabase
      .from('membership_enquiry_history')
      .select('*')
      .eq('enquiry_id', enquiryId)
      .order('created_at', { ascending: false });
    return { data: data || [], error };
  },

  async adminUpdateEnquiry({
    enquiryId,
    status,
    adminNotes,
    assignedTo,
    assignedToName,
    note,
  }) {
    return supabase.rpc('update_membership_enquiry_admin', {
      p_enquiry_id: enquiryId,
      p_status: status,
      p_admin_notes: adminNotes ?? null,
      p_assigned_to: assignedTo || null,
      p_assigned_to_name: assignedToName || null,
      p_note: note || null,
    });
  },
};
