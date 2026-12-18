import type { PostType, Room } from "@/config/community";

export type Profile = {
  user_id: string;
  display_name: string;
  country: string | null;
  room: Room;
  is_tom: boolean;
  notify_comments?: boolean;
  locale?: string | null;
  created_at?: string;
};

export type Author = Pick<
  Profile,
  "user_id" | "display_name" | "country" | "room" | "is_tom"
>;

/** Type specific data kept in community_posts.fields. */
export type PostFields = {
  // What went wrong
  happened?: string;
  cost?: string;
  today?: string;
  // Build of the month
  month?: string; // "2027-01"
  deadline?: string; // "2027-01-31"
  // Price this job
  dimensions?: string;
  material?: string;
  country?: string;
  reveal?: {
    cost_eur: number;
    asked_eur: number;
    left_eur: number;
    text: string;
  };
};

export type Post = {
  id: string;
  author_id: string;
  type: PostType;
  room: Room | "both";
  title: string;
  body: string;
  lang: string;
  visibility: "members" | "private";
  status: "waiting" | "answered" | null;
  answer_body: string | null;
  answer_lang: string | null;
  answered_at: string | null;
  fields: PostFields;
  revealed_at: string | null;
  show_public: boolean;
  hidden: boolean;
  created_at: string;
  author: Author | null;
};

export type Comment = {
  id: string;
  post_id: string;
  parent_id: string | null;
  author_id: string;
  body: string;
  lang: string;
  hidden: boolean;
  created_at: string;
  author: Author | null;
};

export type Build = {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  time_spent: string;
  material_cost: string;
  would_change: string;
  lang: string;
  hidden: boolean;
  created_at: string;
  author: Author | null;
};

export type Media = {
  id: string;
  post_id: string;
  build_id: string | null;
  kind: "image" | "pdf";
  role: "photo" | "plan" | "cutlist" | "answer" | "reveal";
  path: string;
  name: string | null;
  width: number | null;
  height: number | null;
  sort: number;
  /** Short-lived signed link, added by the server before rendering. */
  url?: string;
};

export type Video = {
  id: string;
  post_id: string | null;
  purpose: "post" | "answer" | "reveal";
  status: "uploading" | "processing" | "ready" | "failed";
  captions_status: "none" | "pending" | "translating" | "ready" | "failed";
  captions_langs: string[];
  transcript: string | null;
  transcript_lang: string | null;
  duration: number | null;
  updated_at?: string;
};

/** A text as the member should see it, with the original kept beside it. */
export type Shown = {
  text: string;
  /** Set when `text` is a translation. */
  original?: string;
  /** Language of the original (ISO 639-1). */
  from?: string;
  /** That language's name in the reader's language (made on the server). */
  fromName?: string;
};
