import type { AgentTaskStatus, ChatRole, PipelineStage } from "../types";

export type Database = {
  public: {
    Tables: {
      jobs: {
        Row: {
          id: string;
          title: string;
          description: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          description: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["jobs"]["Insert"]>;
        Relationships: [];
      };
      candidates: {
        Row: {
          id: string;
          job_id: string;
          name: string;
          email: string | null;
          resume_text: string;
          stage: PipelineStage;
          score: number | null;
          score_rationale: string | null;
          outreach_draft: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          name: string;
          email?: string | null;
          resume_text: string;
          stage?: PipelineStage;
          score?: number | null;
          score_rationale?: string | null;
          outreach_draft?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["candidates"]["Insert"]>;
        Relationships: [];
      };
      agent_tasks: {
        Row: {
          id: string;
          job_id: string;
          description: string;
          status: AgentTaskStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          description: string;
          status?: AgentTaskStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["agent_tasks"]["Insert"]>;
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          job_id: string;
          role: ChatRole;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          role: ChatRole;
          content: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["messages"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
