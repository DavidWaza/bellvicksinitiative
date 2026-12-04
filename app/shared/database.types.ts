// GENERATED from the live Supabase schema (project bellvicks-initiative). Do not edit by hand:
// regenerate after every migration (Supabase connector "generate types", or
// `npx supabase gen types typescript --project-id <id> > app/shared/database.types.ts`).

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string;
          actor_email: string | null;
          actor_id: string | null;
          after: Json | null;
          at: string;
          before: Json | null;
          entity: string;
          entity_id: string | null;
          id: number;
          ip: string | null;
        };
        Insert: {
          action: string;
          actor_email?: string | null;
          actor_id?: string | null;
          after?: Json | null;
          at?: string;
          before?: Json | null;
          entity: string;
          entity_id?: string | null;
          id?: never;
          ip?: string | null;
        };
        Update: {
          action?: string;
          actor_email?: string | null;
          actor_id?: string | null;
          after?: Json | null;
          at?: string;
          before?: Json | null;
          entity?: string;
          entity_id?: string | null;
          id?: never;
          ip?: string | null;
        };
        Relationships: [];
      };
      cause_content: {
        Row: {
          created_at: string;
          focus_area: string;
          location: string;
          position: number;
          published: boolean;
          tag: string;
          description: string;
          goal_kobo: number | null;
          media_id: string | null;
          raised_kobo: number | null;
          slug: string;
          status: string | null;
          summary: string;
          supports: string[];
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          created_at?: string;
          focus_area?: string;
          location?: string;
          position?: number;
          published?: boolean;
          tag?: string;
          description?: string;
          goal_kobo?: number | null;
          media_id?: string | null;
          raised_kobo?: number | null;
          slug: string;
          status?: string | null;
          summary?: string;
          supports?: string[];
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          focus_area?: string;
          location?: string;
          position?: number;
          published?: boolean;
          tag?: string;
          description?: string;
          goal_kobo?: number | null;
          media_id?: string | null;
          raised_kobo?: number | null;
          slug?: string;
          status?: string | null;
          summary?: string;
          supports?: string[];
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "cause_content_media_id_fkey";
            columns: ["media_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
        ];
      };
      content_blocks: {
        Row: {
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: Json;
        };
        Insert: {
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value: Json;
        };
        Update: {
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: Json;
        };
        Relationships: [];
      };
      media: {
        Row: {
          alt: string;
          consent: string;
          created_at: string;
          created_by: string | null;
          credit: string;
          height: number | null;
          id: string;
          shows_child: boolean;
          storage_path: string;
          updated_at: string;
          width: number | null;
        };
        Insert: {
          alt?: string;
          consent?: string;
          created_at?: string;
          created_by?: string | null;
          credit?: string;
          height?: number | null;
          id?: string;
          shows_child?: boolean;
          storage_path: string;
          updated_at?: string;
          width?: number | null;
        };
        Update: {
          alt?: string;
          consent?: string;
          created_at?: string;
          created_by?: string | null;
          credit?: string;
          height?: number | null;
          id?: string;
          shows_child?: boolean;
          storage_path?: string;
          updated_at?: string;
          width?: number | null;
        };
        Relationships: [];
      };
      news_posts: {
        Row: {
          body: string;
          category: string;
          created_at: string;
          created_by: string | null;
          excerpt: string;
          id: string;
          kind: string;
          media_id: string | null;
          published_at: string | null;
          slug: string;
          status: Database["public"]["Enums"]["publish_status"];
          title: string;
          updated_at: string;
        };
        Insert: {
          body?: string;
          category?: string;
          created_at?: string;
          created_by?: string | null;
          excerpt?: string;
          id?: string;
          kind?: string;
          media_id?: string | null;
          published_at?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["publish_status"];
          title: string;
          updated_at?: string;
        };
        Update: {
          body?: string;
          category?: string;
          created_at?: string;
          created_by?: string | null;
          excerpt?: string;
          id?: string;
          kind?: string;
          media_id?: string | null;
          published_at?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["publish_status"];
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "news_posts_media_id_fkey";
            columns: ["media_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
        ];
      };
      team_members: {
        Row: {
          bio: string;
          created_at: string;
          id: string;
          media_id: string | null;
          name: string;
          role: string;
          sort: number;
          status: Database["public"]["Enums"]["publish_status"];
          updated_at: string;
        };
        Insert: {
          bio?: string;
          created_at?: string;
          id?: string;
          media_id?: string | null;
          name: string;
          role?: string;
          sort?: number;
          status?: Database["public"]["Enums"]["publish_status"];
          updated_at?: string;
        };
        Update: {
          bio?: string;
          created_at?: string;
          id?: string;
          media_id?: string | null;
          name?: string;
          role?: string;
          sort?: number;
          status?: Database["public"]["Enums"]["publish_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_members_media_id_fkey";
            columns: ["media_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
        ];
      };
      testimonials: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          quote: string;
          role: string;
          sort: number;
          status: Database["public"]["Enums"]["publish_status"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          quote: string;
          role?: string;
          sort?: number;
          status?: Database["public"]["Enums"]["publish_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          quote?: string;
          role?: string;
          sort?: number;
          status?: Database["public"]["Enums"]["publish_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      donations: {
        Row: {
          amount_minor: number;
          created_at: string;
          currency: string;
          donor_email: string;
          donor_name: string;
          id: string;
          kind: Database["public"]["Enums"]["donation_kind"];
          message: string;
          paid_at: string | null;
          paystack_id: string | null;
          reference: string;
          status: Database["public"]["Enums"]["donation_status"];
          target: string;
          updated_at: string;
        };
        Insert: {
          amount_minor: number;
          created_at?: string;
          currency: string;
          donor_email: string;
          donor_name: string;
          id?: string;
          kind: Database["public"]["Enums"]["donation_kind"];
          message?: string;
          paid_at?: string | null;
          paystack_id?: string | null;
          reference: string;
          status: Database["public"]["Enums"]["donation_status"];
          target?: string;
          updated_at?: string;
        };
        Update: {
          amount_minor?: number;
          created_at?: string;
          currency?: string;
          donor_email?: string;
          donor_name?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["donation_kind"];
          message?: string;
          paid_at?: string | null;
          paystack_id?: string | null;
          reference?: string;
          status?: Database["public"]["Enums"]["donation_status"];
          target?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      email_outbox: {
        Row: {
          attempts: number;
          created_at: string;
          id: string;
          inbox: string | null;
          last_error: string | null;
          next_attempt_at: string;
          payload: Json;
          related_id: string | null;
          related_type: string | null;
          resend_id: string | null;
          sent_at: string | null;
          status: string;
          subject: string;
          to_email: string;
        };
        Insert: {
          attempts?: number;
          created_at?: string;
          id?: string;
          inbox?: string | null;
          last_error?: string | null;
          next_attempt_at?: string;
          payload: Json;
          related_id?: string | null;
          related_type?: string | null;
          resend_id?: string | null;
          sent_at?: string | null;
          status?: string;
          subject: string;
          to_email: string;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          id?: string;
          inbox?: string | null;
          last_error?: string | null;
          next_attempt_at?: string;
          payload?: Json;
          related_id?: string | null;
          related_type?: string | null;
          resend_id?: string | null;
          sent_at?: string | null;
          status?: string;
          subject?: string;
          to_email?: string;
        };
        Relationships: [];
      };
      form_submissions: {
        Row: {
          assigned_to: string | null;
          created_at: string;
          email: string;
          form: string;
          id: string;
          inbox: string;
          name: string;
          notes: string;
          payload: Json;
          status: Database["public"]["Enums"]["submission_status"];
          updated_at: string;
        };
        Insert: {
          assigned_to?: string | null;
          created_at?: string;
          email?: string;
          form: string;
          id?: string;
          inbox: string;
          name?: string;
          notes?: string;
          payload: Json;
          status?: Database["public"]["Enums"]["submission_status"];
          updated_at?: string;
        };
        Update: {
          assigned_to?: string | null;
          created_at?: string;
          email?: string;
          form?: string;
          id?: string;
          inbox?: string;
          name?: string;
          notes?: string;
          payload?: Json;
          status?: Database["public"]["Enums"]["submission_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      gift_items: {
        Row: {
          active: boolean;
          blurb: string;
          icon: string;
          id: string;
          name: string;
          price_kobo: number;
          quantity_text: string;
          slug: string;
          sort: number;
          tone: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          blurb?: string;
          icon?: string;
          id?: string;
          name: string;
          price_kobo: number;
          quantity_text?: string;
          slug: string;
          sort?: number;
          tone?: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          blurb?: string;
          icon?: string;
          id?: string;
          name?: string;
          price_kobo?: number;
          quantity_text?: string;
          slug?: string;
          sort?: number;
          tone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      item_donation_files: {
        Row: {
          created_at: string;
          id: string;
          item_donation_id: string;
          kind: string;
          storage_path: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          item_donation_id: string;
          kind: string;
          storage_path: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          item_donation_id?: string;
          kind?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "item_donation_files_item_donation_id_fkey";
            columns: ["item_donation_id"];
            isOneToOne: false;
            referencedRelation: "item_donations";
            referencedColumns: ["id"];
          },
        ];
      };
      item_donations: {
        Row: {
          assigned_to: string | null;
          contact_name: string;
          created_at: string;
          decline_reason: string;
          email: string;
          id: string;
          item_name: string;
          notes: string;
          payload: Json;
          product_id: string | null;
          reference: string;
          status: Database["public"]["Enums"]["item_donation_status"];
          updated_at: string;
          whatsapp: string;
        };
        Insert: {
          assigned_to?: string | null;
          contact_name: string;
          created_at?: string;
          decline_reason?: string;
          email?: string;
          id?: string;
          item_name: string;
          notes?: string;
          payload: Json;
          product_id?: string | null;
          reference: string;
          status?: Database["public"]["Enums"]["item_donation_status"];
          updated_at?: string;
          whatsapp: string;
        };
        Update: {
          assigned_to?: string | null;
          contact_name?: string;
          created_at?: string;
          decline_reason?: string;
          email?: string;
          id?: string;
          item_name?: string;
          notes?: string;
          payload?: Json;
          product_id?: string | null;
          reference?: string;
          status?: Database["public"]["Enums"]["item_donation_status"];
          updated_at?: string;
          whatsapp?: string;
        };
        Relationships: [
          {
            foreignKeyName: "item_donations_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      newsletter_subscribers: {
        Row: {
          consented_at: string;
          email: string;
          id: string;
          source: string;
          status: string;
          unsubscribe_token: string;
          updated_at: string;
        };
        Insert: {
          consented_at?: string;
          email: string;
          id?: string;
          source?: string;
          status?: string;
          unsubscribe_token?: string;
          updated_at?: string;
        };
        Update: {
          consented_at?: string;
          email?: string;
          id?: string;
          source?: string;
          status?: string;
          unsubscribe_token?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_events: {
        Row: {
          actor_id: string | null;
          at: string;
          id: number;
          note: string;
          order_id: string;
          type: string;
        };
        Insert: {
          actor_id?: string | null;
          at?: string;
          id?: never;
          note?: string;
          order_id: string;
          type: string;
        };
        Update: {
          actor_id?: string | null;
          at?: string;
          id?: never;
          note?: string;
          order_id?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      order_files: {
        Row: {
          bytes: number | null;
          created_at: string;
          deleted_at: string | null;
          id: string;
          kind: string;
          line_id: string | null;
          order_id: string;
          storage_path: string;
        };
        Insert: {
          bytes?: number | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          kind: string;
          line_id?: string | null;
          order_id: string;
          storage_path: string;
        };
        Update: {
          bytes?: number | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          kind?: string;
          line_id?: string | null;
          order_id?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "order_files_line_id_fkey";
            columns: ["line_id"];
            isOneToOne: false;
            referencedRelation: "order_lines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_files_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      order_lines: {
        Row: {
          child: Json | null;
          created_at: string;
          gift_item_id: string | null;
          id: string;
          line_kind: Database["public"]["Enums"]["line_kind"];
          options: Json;
          order_id: string;
          product_id: string | null;
          quantity: number;
          title: string;
          unit_kobo: number;
          variant_id: string | null;
        };
        Insert: {
          child?: Json | null;
          created_at?: string;
          gift_item_id?: string | null;
          id?: string;
          line_kind: Database["public"]["Enums"]["line_kind"];
          options?: Json;
          order_id: string;
          product_id?: string | null;
          quantity: number;
          title: string;
          unit_kobo: number;
          variant_id?: string | null;
        };
        Update: {
          child?: Json | null;
          created_at?: string;
          gift_item_id?: string | null;
          id?: string;
          line_kind?: Database["public"]["Enums"]["line_kind"];
          options?: Json;
          order_id?: string;
          product_id?: string | null;
          quantity?: number;
          title?: string;
          unit_kobo?: number;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "order_lines_gift_item_id_fkey";
            columns: ["gift_item_id"];
            isOneToOne: false;
            referencedRelation: "gift_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_lines_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_lines_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_lines_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "product_variants";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          currency: string;
          customer_email: string;
          customer_name: string;
          customer_phone: string;
          delivery: Json;
          delivery_kobo: number;
          extras_kobo: number;
          id: string;
          kind: Database["public"]["Enums"]["order_kind"];
          notes: string;
          paid_at: string | null;
          paystack_id: string | null;
          reference: string;
          status: Database["public"]["Enums"]["order_status"];
          subtotal_kobo: number;
          total_kobo: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          currency?: string;
          customer_email: string;
          customer_name: string;
          customer_phone?: string;
          delivery?: Json;
          delivery_kobo?: number;
          extras_kobo?: number;
          id?: string;
          kind: Database["public"]["Enums"]["order_kind"];
          notes?: string;
          paid_at?: string | null;
          paystack_id?: string | null;
          reference: string;
          status?: Database["public"]["Enums"]["order_status"];
          subtotal_kobo: number;
          total_kobo: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          currency?: string;
          customer_email?: string;
          customer_name?: string;
          customer_phone?: string;
          delivery?: Json;
          delivery_kobo?: number;
          extras_kobo?: number;
          id?: string;
          kind?: Database["public"]["Enums"]["order_kind"];
          notes?: string;
          paid_at?: string | null;
          paystack_id?: string | null;
          reference?: string;
          status?: Database["public"]["Enums"]["order_status"];
          subtotal_kobo?: number;
          total_kobo?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_events: {
        Row: {
          event: string;
          id: number;
          payload: Json;
          provider: string;
          received_at: string;
          reference: string;
        };
        Insert: {
          event: string;
          id?: never;
          payload: Json;
          provider?: string;
          received_at?: string;
          reference: string;
        };
        Update: {
          event?: string;
          id?: never;
          payload?: Json;
          provider?: string;
          received_at?: string;
          reference?: string;
        };
        Relationships: [];
      };
      product_images: {
        Row: {
          alt: string;
          created_at: string;
          id: string;
          product_id: string;
          sort: number;
          storage_path: string;
        };
        Insert: {
          alt?: string;
          created_at?: string;
          id?: string;
          product_id: string;
          sort?: number;
          storage_path: string;
        };
        Update: {
          alt?: string;
          created_at?: string;
          id?: string;
          product_id?: string;
          sort?: number;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_variants: {
        Row: {
          colour: string;
          colour_hex: string | null;
          id: string;
          product_id: string;
          reserved: number;
          size: string;
          sku: string | null;
          sort: number;
          stock: number | null;
        };
        Insert: {
          colour?: string;
          colour_hex?: string | null;
          id?: string;
          product_id: string;
          reserved?: number;
          size?: string;
          sku?: string | null;
          sort?: number;
          stock?: number | null;
        };
        Update: {
          colour?: string;
          colour_hex?: string | null;
          id?: string;
          product_id?: string;
          reserved?: number;
          size?: string;
          sku?: string | null;
          sort?: number;
          stock?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          badge: string | null;
          category: Database["public"]["Enums"]["product_category"];
          created_at: string;
          description: string;
          details: string[];
          donor_name: string | null;
          id: string;
          item_donation_id: string | null;
          name: string;
          price_kobo: number;
          published_at: string | null;
          show_donor: boolean;
          slug: string;
          sort: number;
          status: Database["public"]["Enums"]["publish_status"];
          summary: string;
          updated_at: string;
        };
        Insert: {
          badge?: string | null;
          category: Database["public"]["Enums"]["product_category"];
          created_at?: string;
          description?: string;
          details?: string[];
          donor_name?: string | null;
          id?: string;
          item_donation_id?: string | null;
          name: string;
          price_kobo: number;
          published_at?: string | null;
          show_donor?: boolean;
          slug: string;
          sort?: number;
          status?: Database["public"]["Enums"]["publish_status"];
          summary?: string;
          updated_at?: string;
        };
        Update: {
          badge?: string | null;
          category?: Database["public"]["Enums"]["product_category"];
          created_at?: string;
          description?: string;
          details?: string[];
          donor_name?: string | null;
          id?: string;
          item_donation_id?: string | null;
          name?: string;
          price_kobo?: number;
          published_at?: string | null;
          show_donor?: boolean;
          slug?: string;
          sort?: number;
          status?: Database["public"]["Enums"]["publish_status"];
          summary?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_item_donation_fk";
            columns: ["item_donation_id"];
            isOneToOne: false;
            referencedRelation: "item_donations";
            referencedColumns: ["id"];
          },
        ];
      };
      settings: {
        Row: {
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: Json;
        };
        Insert: {
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value: Json;
        };
        Update: {
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: Json;
        };
        Relationships: [];
      };
      sponsorship_applications: {
        Row: {
          assigned_to: string | null;
          created_at: string;
          form: string;
          id: string;
          official: Json;
          payload: Json;
          reference: string;
          status: Database["public"]["Enums"]["submission_status"];
          updated_at: string;
        };
        Insert: {
          assigned_to?: string | null;
          created_at?: string;
          form: string;
          id?: string;
          official?: Json;
          payload: Json;
          reference: string;
          status?: Database["public"]["Enums"]["submission_status"];
          updated_at?: string;
        };
        Update: {
          assigned_to?: string | null;
          created_at?: string;
          form?: string;
          id?: string;
          official?: Json;
          payload?: Json;
          reference?: string;
          status?: Database["public"]["Enums"]["submission_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      sponsorship_files: {
        Row: {
          application_id: string;
          created_at: string;
          field: string;
          id: string;
          storage_path: string;
        };
        Insert: {
          application_id: string;
          created_at?: string;
          field: string;
          id?: string;
          storage_path: string;
        };
        Update: {
          application_id?: string;
          created_at?: string;
          field?: string;
          id?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sponsorship_files_application_id_fkey";
            columns: ["application_id"];
            isOneToOne: false;
            referencedRelation: "sponsorship_applications";
            referencedColumns: ["id"];
          },
        ];
      };
      staff: {
        Row: {
          active: boolean;
          created_at: string;
          email: string;
          full_name: string;
          last_seen_at: string | null;
          role: Database["public"]["Enums"]["staff_role"];
          updated_at: string;
          user_id: string;
        };
        Insert: {
          active?: boolean;
          created_at?: string;
          email: string;
          full_name?: string;
          last_seen_at?: string | null;
          role: Database["public"]["Enums"]["staff_role"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          email?: string;
          full_name?: string;
          last_seen_at?: string | null;
          role?: Database["public"]["Enums"]["staff_role"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      storybook_requests: {
        Row: {
          child: Json;
          child_name: string;
          consent: boolean;
          created_at: string;
          delete_after: string;
          id: string;
          order_id: string | null;
          parent_email: string;
          photo_path: string | null;
          stories: Json;
        };
        Insert: {
          child: Json;
          child_name: string;
          consent: boolean;
          created_at?: string;
          delete_after?: string;
          id?: string;
          order_id?: string | null;
          parent_email: string;
          photo_path?: string | null;
          stories?: Json;
        };
        Update: {
          child?: Json;
          child_name?: string;
          consent?: boolean;
          created_at?: string;
          delete_after?: string;
          id?: string;
          order_id?: string | null;
          parent_email?: string;
          photo_path?: string | null;
          stories?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "storybook_requests_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      abandon_stale_orders: { Args: { p_hours?: number }; Returns: number };
      bootstrap_owner: {
        Args: { p_email: string; p_name?: string };
        Returns: string;
      };
      commit_order_stock: { Args: { p_order: string }; Returns: undefined };
      erase_person: { Args: { p_email: string }; Returns: Json };
      product_order_count: { Args: { p_product: string }; Returns: number };
      release_order_stock: { Args: { p_order: string }; Returns: undefined };
      reserve_order_stock: { Args: { p_order: string }; Returns: boolean };
      reserve_variant: {
        Args: { p_qty: number; p_variant: string };
        Returns: boolean;
      };
    };
    Enums: {
      donation_kind: "one_off" | "pledge" | "monthly_pledge" | "monthly";
      donation_status:
        | "pending"
        | "paid"
        | "pledged"
        | "followed_up"
        | "received"
        | "lapsed"
        | "refunded"
        | "abandoned";
      item_donation_status: "new" | "reviewing" | "accepted" | "collected" | "listed" | "declined";
      line_kind: "storybook" | "colouring" | "product" | "gift";
      order_kind: "storybook" | "shop";
      order_status:
        | "pending"
        | "paid"
        | "in_production"
        | "shipped"
        | "delivered"
        | "given"
        | "refunded"
        | "cancelled"
        | "abandoned";
      product_category: "clothing" | "bags" | "home" | "stationery" | "gifts";
      publish_status: "draft" | "published" | "archived";
      staff_role:
        | "owner"
        | "admin"
        | "fulfilment"
        | "shop_manager"
        | "finance"
        | "content_editor"
        | "programmes";
      submission_status: "new" | "in_review" | "approved" | "declined" | "closed";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
