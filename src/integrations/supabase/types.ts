export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.2';
  };
  public: {
    Tables: {
      academy_batches: {
        Row: {
          created_at: string;
          days: string;
          display_order: number;
          end_time: string | null;
          id: string;
          is_active: boolean;
          max_age: number | null;
          min_age: number | null;
          name: string;
          note: string | null;
          program_name: string | null;
          start_time: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          days: string;
          display_order?: number;
          end_time?: string | null;
          id?: string;
          is_active?: boolean;
          max_age?: number | null;
          min_age?: number | null;
          name: string;
          note?: string | null;
          program_name?: string | null;
          start_time: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          days?: string;
          display_order?: number;
          end_time?: string | null;
          id?: string;
          is_active?: boolean;
          max_age?: number | null;
          min_age?: number | null;
          name?: string;
          note?: string | null;
          program_name?: string | null;
          start_time?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      academy_settings: {
        Row: {
          id: string;
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value: string;
        };
        Update: {
          id?: string;
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: string;
        };
        Relationships: [];
      };
      admin_users: {
        Row: {
          created_at: string | null;
          email: string;
          id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          email: string;
          id?: string;
        };
        Update: {
          created_at?: string | null;
          email?: string;
          id?: string;
        };
        Relationships: [];
      };
      announcement_delivery_logs: {
        Row: {
          announcement_title: string;
          announcement_type: string;
          created_at: string;
          failed_count: number;
          id: string;
          metadata: NonNullable<Json>;
          sent_count: number;
          total_recipients: number;
          triggered_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          announcement_title: string;
          announcement_type: string;
          created_at?: string;
          failed_count?: number;
          id?: string;
          metadata?: NonNullable<Json>;
          sent_count?: number;
          total_recipients?: number;
          triggered_by?: string | null;
        };
        Update: {
          announcement_title?: string;
          announcement_type?: string;
          created_at?: string;
          failed_count?: number;
          id?: string;
          metadata?: NonNullable<Json>;
          sent_count?: number;
          total_recipients?: number;
          triggered_by?: string | null;
        };
        Relationships: [];
      };
      announcements: {
        Row: {
          content: string;
          created_at: string;
          created_by: string | null;
          expires_at: string | null;
          id: string;
          is_active: boolean;
          priority: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string;
          created_by?: string | null;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          priority?: string;
          title: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          created_by?: string | null;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          priority?: string;
          title?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          created_at: string | null;
          id: string;
          ip_address: unknown;
          new_values: Json | null;
          old_values: Json | null;
          operation: string;
          record_id: string | null;
          table_name: string;
          user_agent: string | null;
          user_email: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id?: string;
          ip_address?: unknown;
          new_values?: Json | null;
          old_values?: Json | null;
          operation: string;
          record_id?: string | null;
          table_name: string;
          user_agent?: string | null;
          user_email?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          ip_address?: unknown;
          new_values?: Json | null;
          old_values?: Json | null;
          operation?: string;
          record_id?: string | null;
          table_name?: string;
          user_agent?: string | null;
          user_email?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      belt_exam_notifications: {
        Row: {
          created_at: string;
          discipline: string | null;
          event_id: string | null;
          exam_date: string;
          id: string;
          is_read: boolean;
          message: string;
          student_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          discipline?: string | null;
          event_id?: string | null;
          exam_date: string;
          id?: string;
          is_read?: boolean;
          message: string;
          student_id: string;
          title: string;
        };
        Update: {
          created_at?: string;
          discipline?: string | null;
          event_id?: string | null;
          exam_date?: string;
          id?: string;
          is_read?: boolean;
          message?: string;
          student_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'belt_exam_notifications_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'belt_exam_notifications_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'belt_exam_notifications_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
        ];
      };
      belt_levels: {
        Row: {
          color: string;
          created_at: string;
          discipline: string | null;
          id: string;
          min_age: number | null;
          min_sessions: number | null;
          next_level_id: string | null;
          rank: number;
          requirements: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          color: string;
          created_at?: string;
          discipline?: string | null;
          id?: string;
          min_age?: number | null;
          min_sessions?: number | null;
          next_level_id?: string | null;
          rank: number;
          requirements?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          color?: string;
          created_at?: string;
          discipline?: string | null;
          id?: string;
          min_age?: number | null;
          min_sessions?: number | null;
          next_level_id?: string | null;
          rank?: number;
          requirements?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'belt_levels_next_level_id_fkey';
            columns: ['next_level_id'];
            isOneToOne: false;
            referencedRelation: 'belt_levels';
            referencedColumns: ['id'];
          },
        ];
      };
      blogs: {
        Row: {
          content: string;
          created_at: string | null;
          created_by: string | null;
          description: string | null;
          id: string;
          image_url: string | null;
          published_at: string | null;
          title: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string | null;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          published_at?: string | null;
          title: string;
          updated_at?: string | null;
        };
        Update: {
          content?: string;
          created_at?: string | null;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          published_at?: string | null;
          title?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      coaches: {
        Row: {
          bio: string;
          created_at: string;
          display_order: number;
          id: string;
          image_url: string | null;
          is_active: boolean;
          name: string;
          role: string;
          specialties: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          bio?: string;
          created_at?: string;
          display_order?: number;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          name: string;
          role?: string;
          specialties?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          bio?: string;
          created_at?: string;
          display_order?: number;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          name?: string;
          role?: string;
          specialties?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [];
      };
      competition_certificates: {
        Row: {
          certificate_url: string;
          competition_id: string;
          id: string;
          student_id: string;
          uploaded_at: string;
          uploaded_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          certificate_url: string;
          competition_id: string;
          id?: string;
          student_id: string;
          uploaded_at?: string;
          uploaded_by?: string | null;
        };
        Update: {
          certificate_url?: string;
          competition_id?: string;
          id?: string;
          student_id?: string;
          uploaded_at?: string;
          uploaded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'competition_certificates_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'competition_certificates_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'competition_certificates_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
        ];
      };
      competition_registrations: {
        Row: {
          competition_id: string;
          id: string;
          position: string | null;
          position_notes: string | null;
          registered_at: string;
          status: string;
          student_id: string;
        };
        ComputedFields: never;
        Insert: {
          competition_id: string;
          id?: string;
          position?: string | null;
          position_notes?: string | null;
          registered_at?: string;
          status?: string;
          student_id: string;
        };
        Update: {
          competition_id?: string;
          id?: string;
          position?: string | null;
          position_notes?: string | null;
          registered_at?: string;
          status?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'competition_registrations_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'competition_registrations_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'competition_registrations_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
        ];
      };
      competitions: {
        Row: {
          created_at: string;
          created_by: string | null;
          date: string;
          description: string | null;
          end_date: string | null;
          id: string;
          image_url: string | null;
          location_lat: number | null;
          location_lng: number | null;
          location_text: string | null;
          max_participants: number | null;
          name: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          date: string;
          description?: string | null;
          end_date?: string | null;
          id?: string;
          image_url?: string | null;
          location_lat?: number | null;
          location_lng?: number | null;
          location_text?: string | null;
          max_participants?: number | null;
          name: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          date?: string;
          description?: string | null;
          end_date?: string | null;
          id?: string;
          image_url?: string | null;
          location_lat?: number | null;
          location_lng?: number | null;
          location_text?: string | null;
          max_participants?: number | null;
          name?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      discipline_levels: {
        Row: {
          created_at: string;
          description: string | null;
          discipline: string;
          id: string;
          level_name: string;
          level_order: number;
          requirements: Json | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          discipline: string;
          id?: string;
          level_name: string;
          level_order?: number;
          requirements?: Json | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          discipline?: string;
          id?: string;
          level_name?: string;
          level_order?: number;
          requirements?: Json | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      disciplines: {
        Row: {
          created_at: string;
          description: string | null;
          display_order: number;
          has_stripes: boolean;
          id: string;
          is_active: boolean;
          name: string;
          type: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          has_stripes?: boolean;
          id?: string;
          is_active?: boolean;
          name: string;
          type?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          display_order?: number;
          has_stripes?: boolean;
          id?: string;
          is_active?: boolean;
          name?: string;
          type?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      enrollment_email_events: {
        Row: {
          action: string;
          created_at: string;
          enrollment_request_id: string;
          error_message: string | null;
          id: string;
          idempotency_key: string;
          provider_message_id: string | null;
          recipient_email: string;
          sent_at: string | null;
          status: string;
          subject: string;
          triggered_by: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          created_at?: string;
          enrollment_request_id: string;
          error_message?: string | null;
          id?: string;
          idempotency_key: string;
          provider_message_id?: string | null;
          recipient_email: string;
          sent_at?: string | null;
          status?: string;
          subject: string;
          triggered_by?: string | null;
          updated_at?: string;
        };
        Update: {
          action?: string;
          created_at?: string;
          enrollment_request_id?: string;
          error_message?: string | null;
          id?: string;
          idempotency_key?: string;
          provider_message_id?: string | null;
          recipient_email?: string;
          sent_at?: string | null;
          status?: string;
          subject?: string;
          triggered_by?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'enrollment_email_events_enrollment_request_id_fkey';
            columns: ['enrollment_request_id'];
            isOneToOne: false;
            referencedRelation: 'enrollment_requests';
            referencedColumns: ['id'];
          },
        ];
      };
      enrollment_requests: {
        Row: {
          aadhar_number: string | null;
          admin_notes: string | null;
          age: number;
          approved_email_sent: boolean;
          approved_email_sent_at: string | null;
          contacted_email_sent: boolean;
          contacted_email_sent_at: string | null;
          created_at: string;
          gender: string;
          id: string;
          linked_student_id: string | null;
          message: string | null;
          parent_email: string | null;
          parent_name: string;
          parent_phone: string | null;
          program: string;
          rejected_email_sent: boolean;
          rejected_email_sent_at: string | null;
          reviewed_at: string | null;
          reviewed_by: string | null;
          staff_notified_at: string | null;
          status: string;
          student_email: string | null;
          student_name: string;
          student_phone: string | null;
        };
        ComputedFields: never;
        Insert: {
          aadhar_number?: string | null;
          admin_notes?: string | null;
          age: number;
          approved_email_sent?: boolean;
          approved_email_sent_at?: string | null;
          contacted_email_sent?: boolean;
          contacted_email_sent_at?: string | null;
          created_at?: string;
          gender: string;
          id?: string;
          linked_student_id?: string | null;
          message?: string | null;
          parent_email?: string | null;
          parent_name: string;
          parent_phone?: string | null;
          program: string;
          rejected_email_sent?: boolean;
          rejected_email_sent_at?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          staff_notified_at?: string | null;
          status?: string;
          student_email?: string | null;
          student_name: string;
          student_phone?: string | null;
        };
        Update: {
          aadhar_number?: string | null;
          admin_notes?: string | null;
          age?: number;
          approved_email_sent?: boolean;
          approved_email_sent_at?: string | null;
          contacted_email_sent?: boolean;
          contacted_email_sent_at?: string | null;
          created_at?: string;
          gender?: string;
          id?: string;
          linked_student_id?: string | null;
          message?: string | null;
          parent_email?: string | null;
          parent_name?: string;
          parent_phone?: string | null;
          program?: string;
          rejected_email_sent?: boolean;
          rejected_email_sent_at?: string | null;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          staff_notified_at?: string | null;
          status?: string;
          student_email?: string | null;
          student_name?: string;
          student_phone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'enrollment_requests_linked_student_id_fkey';
            columns: ['linked_student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'enrollment_requests_linked_student_id_fkey';
            columns: ['linked_student_id'];
            isOneToOne: false;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
        ];
      };
      events: {
        Row: {
          date: string;
          description: string | null;
          end_date: string | null;
          from_date: string | null;
          id: string;
          image_url: string | null;
          location: string | null;
          tag: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          date: string;
          description?: string | null;
          end_date?: string | null;
          from_date?: string | null;
          id?: string;
          image_url?: string | null;
          location?: string | null;
          tag?: string | null;
          title: string;
        };
        Update: {
          date?: string;
          description?: string | null;
          end_date?: string | null;
          from_date?: string | null;
          id?: string;
          image_url?: string | null;
          location?: string | null;
          tag?: string | null;
          title?: string;
        };
        Relationships: [];
      };
      fees: {
        Row: {
          balance_due: number;
          created_at: string | null;
          id: string;
          month: number;
          monthly_fee: number;
          notes: string | null;
          paid_amount: number;
          program_name: string;
          receipt_url: string | null;
          status: string | null;
          student_id: string;
          updated_at: string | null;
          year: number;
        };
        ComputedFields: never;
        Insert: {
          balance_due?: number;
          created_at?: string | null;
          id?: string;
          month: number;
          monthly_fee: number;
          notes?: string | null;
          paid_amount?: number;
          program_name?: string;
          receipt_url?: string | null;
          status?: string | null;
          student_id: string;
          updated_at?: string | null;
          year: number;
        };
        Update: {
          balance_due?: number;
          created_at?: string | null;
          id?: string;
          month?: number;
          monthly_fee?: number;
          notes?: string | null;
          paid_amount?: number;
          program_name?: string;
          receipt_url?: string | null;
          status?: string | null;
          student_id?: string;
          updated_at?: string | null;
          year?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'fees_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'fees_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
        ];
      };
      gallery_images: {
        Row: {
          caption: string | null;
          created_at: string | null;
          created_by: string | null;
          id: string;
          image_url: string;
          tag: string | null;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          id?: string;
          image_url: string;
          tag?: string | null;
        };
        Update: {
          caption?: string | null;
          created_at?: string | null;
          created_by?: string | null;
          id?: string;
          image_url?: string;
          tag?: string | null;
        };
        Relationships: [];
      };
      news: {
        Row: {
          created_at: string | null;
          created_by: string | null;
          date: string;
          id: string;
          image_url: string | null;
          short_description: string | null;
          status: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          created_by?: string | null;
          date: string;
          id?: string;
          image_url?: string | null;
          short_description?: string | null;
          status?: string | null;
          title: string;
        };
        Update: {
          created_at?: string | null;
          created_by?: string | null;
          date?: string;
          id?: string;
          image_url?: string | null;
          short_description?: string | null;
          status?: string | null;
          title?: string;
        };
        Relationships: [];
      };
      program_testimonials: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          is_published: boolean;
          program_slug: string;
          rating: number;
          review: string;
          student_name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_published?: boolean;
          program_slug: string;
          rating?: number;
          review: string;
          student_name: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_published?: boolean;
          program_slug?: string;
          rating?: number;
          review?: string;
          student_name?: string;
        };
        Relationships: [];
      };
      programs: {
        Row: {
          age_group: string;
          benefits: NonNullable<Json>;
          category: string;
          created_at: string;
          display_order: number;
          duration: string;
          full_description: string;
          icon: string;
          id: string;
          image_url: string | null;
          is_active: boolean;
          level: string;
          schedule: string;
          short_description: string;
          slug: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          age_group?: string;
          benefits?: NonNullable<Json>;
          category?: string;
          created_at?: string;
          display_order?: number;
          duration?: string;
          full_description?: string;
          icon?: string;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          level?: string;
          schedule?: string;
          short_description?: string;
          slug: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          age_group?: string;
          benefits?: NonNullable<Json>;
          category?: string;
          created_at?: string;
          display_order?: number;
          duration?: string;
          full_description?: string;
          icon?: string;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          level?: string;
          schedule?: string;
          short_description?: string;
          slug?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      promotion_history: {
        Row: {
          created_at: string;
          from_belt_id: string | null;
          id: string;
          notes: string | null;
          promoted_at: string;
          promoted_by: string | null;
          student_id: string;
          to_belt_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          from_belt_id?: string | null;
          id?: string;
          notes?: string | null;
          promoted_at?: string;
          promoted_by?: string | null;
          student_id: string;
          to_belt_id: string;
        };
        Update: {
          created_at?: string;
          from_belt_id?: string | null;
          id?: string;
          notes?: string | null;
          promoted_at?: string;
          promoted_by?: string | null;
          student_id?: string;
          to_belt_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'promotion_history_from_belt_id_fkey';
            columns: ['from_belt_id'];
            isOneToOne: false;
            referencedRelation: 'belt_levels';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'promotion_history_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'promotion_history_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'promotion_history_to_belt_id_fkey';
            columns: ['to_belt_id'];
            isOneToOne: false;
            referencedRelation: 'belt_levels';
            referencedColumns: ['id'];
          },
        ];
      };
      push_notification_delivery_logs: {
        Row: {
          body: string;
          created_at: string;
          failed_count: number;
          id: string;
          metadata: NonNullable<Json>;
          portal_scope: string | null;
          sent_count: number;
          target_url: string | null;
          target_user_id: string | null;
          title: string;
          total_targets: number;
          triggered_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          failed_count?: number;
          id?: string;
          metadata?: NonNullable<Json>;
          portal_scope?: string | null;
          sent_count?: number;
          target_url?: string | null;
          target_user_id?: string | null;
          title: string;
          total_targets?: number;
          triggered_by?: string | null;
        };
        Update: {
          body?: string;
          created_at?: string;
          failed_count?: number;
          id?: string;
          metadata?: NonNullable<Json>;
          portal_scope?: string | null;
          sent_count?: number;
          target_url?: string | null;
          target_user_id?: string | null;
          title?: string;
          total_targets?: number;
          triggered_by?: string | null;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          auth_user_id: string | null;
          created_at: string;
          disable_reason: string | null;
          disabled_at: string | null;
          endpoint: string;
          expiration_time: number | null;
          fail_count: number;
          id: string;
          is_active: boolean;
          last_seen_at: string;
          metadata: NonNullable<Json>;
          p256dh: string;
          portal_scope: string;
          updated_at: string;
          user_agent: string | null;
        };
        ComputedFields: never;
        Insert: {
          auth: string;
          auth_user_id?: string | null;
          created_at?: string;
          disable_reason?: string | null;
          disabled_at?: string | null;
          endpoint: string;
          expiration_time?: number | null;
          fail_count?: number;
          id?: string;
          is_active?: boolean;
          last_seen_at?: string;
          metadata?: NonNullable<Json>;
          p256dh: string;
          portal_scope: string;
          updated_at?: string;
          user_agent?: string | null;
        };
        Update: {
          auth?: string;
          auth_user_id?: string | null;
          created_at?: string;
          disable_reason?: string | null;
          disabled_at?: string | null;
          endpoint?: string;
          expiration_time?: number | null;
          fail_count?: number;
          id?: string;
          is_active?: boolean;
          last_seen_at?: string;
          metadata?: NonNullable<Json>;
          p256dh?: string;
          portal_scope?: string;
          updated_at?: string;
          user_agent?: string | null;
        };
        Relationships: [];
      };
      sensitive_data_audit: {
        Row: {
          accessed_at: string | null;
          action: string;
          details: Json | null;
          id: string;
          ip_address: string | null;
          record_id: string | null;
          table_name: string;
          user_email: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          accessed_at?: string | null;
          action: string;
          details?: Json | null;
          id?: string;
          ip_address?: string | null;
          record_id?: string | null;
          table_name: string;
          user_email?: string | null;
          user_id?: string | null;
        };
        Update: {
          accessed_at?: string | null;
          action?: string;
          details?: Json | null;
          id?: string;
          ip_address?: string | null;
          record_id?: string | null;
          table_name?: string;
          user_email?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      student_discipline_progress: {
        Row: {
          coach_notes: string | null;
          completed_at: string | null;
          created_at: string;
          discipline_level_id: string;
          id: string;
          milestones: Json | null;
          started_at: string;
          status: string;
          student_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          coach_notes?: string | null;
          completed_at?: string | null;
          created_at?: string;
          discipline_level_id: string;
          id?: string;
          milestones?: Json | null;
          started_at?: string;
          status?: string;
          student_id: string;
          updated_at?: string;
        };
        Update: {
          coach_notes?: string | null;
          completed_at?: string | null;
          created_at?: string;
          discipline_level_id?: string;
          id?: string;
          milestones?: Json | null;
          started_at?: string;
          status?: string;
          student_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'student_discipline_progress_discipline_level_id_fkey';
            columns: ['discipline_level_id'];
            isOneToOne: false;
            referencedRelation: 'discipline_levels';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_discipline_progress_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_discipline_progress_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
        ];
      };
      student_portal_accounts: {
        Row: {
          auth_user_id: string;
          created_at: string;
          id: string;
          login_id: string;
          student_id: string;
        };
        ComputedFields: never;
        Insert: {
          auth_user_id: string;
          created_at?: string;
          id?: string;
          login_id: string;
          student_id: string;
        };
        Update: {
          auth_user_id?: string;
          created_at?: string;
          id?: string;
          login_id?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'student_portal_accounts_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: true;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_portal_accounts_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: true;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
        ];
      };
      student_program_fee_overrides: {
        Row: {
          created_at: string;
          id: string;
          monthly_fee: number;
          program_name: string;
          student_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          monthly_fee: number;
          program_name: string;
          student_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          monthly_fee?: number;
          program_name?: string;
          student_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'student_program_fee_overrides_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_program_fee_overrides_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
        ];
      };
      student_programs: {
        Row: {
          academy_batch_id: string | null;
          batch: string;
          created_at: string;
          custom_timing: string | null;
          id: string;
          is_primary: boolean;
          joined_at: string;
          program_name: string;
          student_id: string;
        };
        ComputedFields: never;
        Insert: {
          academy_batch_id?: string | null;
          batch?: string;
          created_at?: string;
          custom_timing?: string | null;
          id?: string;
          is_primary?: boolean;
          joined_at?: string;
          program_name: string;
          student_id: string;
        };
        Update: {
          academy_batch_id?: string | null;
          batch?: string;
          created_at?: string;
          custom_timing?: string | null;
          id?: string;
          is_primary?: boolean;
          joined_at?: string;
          program_name?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'student_programs_academy_batch_id_fkey';
            columns: ['academy_batch_id'];
            isOneToOne: false;
            referencedRelation: 'academy_batches';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_programs_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_programs_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
        ];
      };
      student_progress: {
        Row: {
          assessed_by: string | null;
          assessment_date: string | null;
          belt_level_id: string;
          coach_notes: string | null;
          created_at: string;
          evidence_media_urls: string[];
          id: string;
          status: string;
          stripe_count: number | null;
          student_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          assessed_by?: string | null;
          assessment_date?: string | null;
          belt_level_id: string;
          coach_notes?: string | null;
          created_at?: string;
          evidence_media_urls?: string[];
          id?: string;
          status?: string;
          stripe_count?: number | null;
          student_id: string;
          updated_at?: string;
        };
        Update: {
          assessed_by?: string | null;
          assessment_date?: string | null;
          belt_level_id?: string;
          coach_notes?: string | null;
          created_at?: string;
          evidence_media_urls?: string[];
          id?: string;
          status?: string;
          stripe_count?: number | null;
          student_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'student_progress_belt_level_id_fkey';
            columns: ['belt_level_id'];
            isOneToOne: false;
            referencedRelation: 'belt_levels';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_progress_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'student_progress_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'students_masked';
            referencedColumns: ['id'];
          },
        ];
      };
      students: {
        Row: {
          aadhar_number: string;
          created_at: string | null;
          created_by: string | null;
          default_monthly_fee: number;
          discount_percent: number;
          encrypted_aadhar_number: string | null;
          fee_status: string | null;
          id: string;
          join_date: string;
          name: string;
          parent_contact: string;
          parent_email: string | null;
          parent_name: string;
          profile_image_url: string | null;
          program: string;
        };
        ComputedFields: never;
        Insert: {
          aadhar_number: string;
          created_at?: string | null;
          created_by?: string | null;
          default_monthly_fee?: number;
          discount_percent?: number;
          encrypted_aadhar_number?: string | null;
          fee_status?: string | null;
          id?: string;
          join_date: string;
          name: string;
          parent_contact: string;
          parent_email?: string | null;
          parent_name: string;
          profile_image_url?: string | null;
          program: string;
        };
        Update: {
          aadhar_number?: string;
          created_at?: string | null;
          created_by?: string | null;
          default_monthly_fee?: number;
          discount_percent?: number;
          encrypted_aadhar_number?: string | null;
          fee_status?: string | null;
          id?: string;
          join_date?: string;
          name?: string;
          parent_contact?: string;
          parent_email?: string | null;
          parent_name?: string;
          profile_image_url?: string | null;
          program?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string | null;
          id: string;
          role: Database['public']['Enums']['app_role'];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id?: string;
          role: Database['public']['Enums']['app_role'];
          user_id: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          role?: Database['public']['Enums']['app_role'];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      students_masked: {
        Row: {
          aadhar_number_full: string | null;
          aadhar_number_masked: string | null;
          created_at: string | null;
          created_by: string | null;
          default_monthly_fee: number | null;
          encrypted_aadhar_number: string | null;
          fee_status: string | null;
          id: string | null;
          join_date: string | null;
          name: string | null;
          parent_contact_full: string | null;
          parent_contact_masked: string | null;
          parent_name: string | null;
          profile_image_url: string | null;
          program: string | null;
        };
        ComputedFields: never;
        Insert: {
          aadhar_number_full?: string | null;
          aadhar_number_masked?: never;
          created_at?: string | null;
          created_by?: string | null;
          default_monthly_fee?: number | null;
          encrypted_aadhar_number?: string | null;
          fee_status?: string | null;
          id?: string | null;
          join_date?: string | null;
          name?: string | null;
          parent_contact_full?: string | null;
          parent_contact_masked?: never;
          parent_name?: string | null;
          profile_image_url?: string | null;
          program?: string | null;
        };
        Update: {
          aadhar_number_full?: string | null;
          aadhar_number_masked?: never;
          created_at?: string | null;
          created_by?: string | null;
          default_monthly_fee?: number | null;
          encrypted_aadhar_number?: string | null;
          fee_status?: string | null;
          id?: string | null;
          join_date?: string | null;
          name?: string | null;
          parent_contact_full?: string | null;
          parent_contact_masked?: never;
          parent_name?: string | null;
          profile_image_url?: string | null;
          program?: string | null;
        };
        Relationships: [];
      };
      vw_duplicate_active_enrollment_aadhar: {
        Row: {
          aadhar_number: string | null;
          active_count: number | null;
          first_created_at: string | null;
          last_created_at: string | null;
          request_ids: string[] | null;
          statuses: string[] | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      admin_content_counts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          announcements: number;
          blogs: number;
          events: number;
          gallery: number;
          news: number;
        }[];
      };
      admin_dashboard_summary: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      admin_queue_counts: {
        Args: Record<PropertyKey, never>;
        Returns: {
          pending_enrollments: number;
          unpaid_fees: number;
        }[];
      };
      clean_duplicate_active_enrollment_aadhar: {
        Args: {
          p_aadhar_number: string;
          p_admin_note?: string;
          p_keep_request_id: string;
        };
        Returns: number;
      };
      clean_stale_push_subscriptions: {
        Args: { p_inactive_days?: number; p_max_fail_count?: number };
        Returns: number;
      };
      clear_cms_logs: { Args: Record<PropertyKey, never>; Returns: number };
      clear_delivery_logs: { Args: { p_scope: string }; Returns: number };
      cms_delete_role: { Args: { p_id: string }; Returns: undefined };
      cms_find_users: { Args: { p_search: string }; Returns: Json };
      cms_list_roles: { Args: Record<PropertyKey, never>; Returns: Json };
      cms_log_counts: { Args: Record<PropertyKey, never>; Returns: Json };
      cms_my_access: { Args: Record<PropertyKey, never>; Returns: Json };
      cms_notice_recipients: {
        Args: { p_role: string; p_user: string };
        Returns: {
          display_name: string;
          grants: string[];
          login_id: string;
          parent_email: string;
          role_names: string[];
          student_email: string;
          user_id: string;
        }[];
      };
      cms_open_workspace: { Args: Record<PropertyKey, never>; Returns: Json };
      cms_save_role: {
        Args: { p_id: string; p_name: string; p_permissions: string[] };
        Returns: string;
      };
      cms_set_user_access: {
        Args: {
          p_permissions: string[];
          p_role_ids: string[];
          p_user_id: string;
        };
        Returns: undefined;
      };
      consume_student_pin: {
        Args: { p_digest: string; p_login: string };
        Returns: string;
      };
      decrypt_sensitive_data: {
        Args: { encrypted_data: string };
        Returns: string;
      };
      encrypt_sensitive_data: { Args: { data_text: string }; Returns: string };
      has_role:
        | {
            Args: {
              _role: Database['public']['Enums']['app_role'];
              _user_id: string;
            };
            Returns: boolean;
          }
        | { Args: { required_role: string }; Returns: boolean };
      increment_push_failures: {
        Args: { p_subscription_ids: string[] };
        Returns: number;
      };
      is_academy_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      issue_student_pin: {
        Args: { p_auth: string; p_digest: string; p_tag: string };
        Returns: string;
      };
      link_student_login: {
        Args: {
          p_aadhaar: string;
          p_admin: string;
          p_auth: string;
          p_join_date: string;
          p_login: string;
          p_request: string;
          p_student: string;
        };
        Returns: string;
      };
      log_sensitive_data_access: {
        Args: { p_action?: string; p_record_id: string; p_table_name: string };
        Returns: undefined;
      };
      mask_aadhar: { Args: { aadhar_number: string }; Returns: string };
      mask_phone: { Args: { phone_number: string }; Returns: string };
      reserve_student_login: { Args: { p_join_date: string }; Returns: string };
      validate_aadhar: { Args: { aadhar_text: string }; Returns: boolean };
      validate_phone: { Args: { phone_text: string }; Returns: boolean };
    };
    Enums: {
      app_role:
        | 'super_admin'
        | 'finance_admin'
        | 'content_admin'
        | 'instructor'
        | 'student'
        | 'admin'
        | 'staff';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: [
        'super_admin',
        'finance_admin',
        'content_admin',
        'instructor',
        'student',
        'admin',
        'staff',
      ],
    },
  },
} as const;
