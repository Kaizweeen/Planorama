export interface User {
  id: number;
  full_name: string;
  email: string;
  avatar_url: string | null;
  has_password: boolean; // false for Google-only accounts
  course: string;
  week_start: number; // 0 = Sunday, 1 = Monday
  notif_email: boolean;
  notif_push: boolean;
}

export interface Task {
  id: number;
  title: string;
  due_date: string | null; // ISO "YYYY-MM-DD", or null for no due date
  due_label: string; // derived client-side from due_date
  is_today: boolean; // derived client-side
  completed: boolean;
  group_id: number | null; // null = personal task
  group_name: string | null; // set when it's a group task
}

export interface GroupMember {
  user_id: number;
  name: string;
  avatar_url: string | null;
  is_self: boolean;
  is_owner: boolean;
}

// One calendar date and who (in a group) marked themselves available on it.
export interface AvailDay {
  date: string; // ISO "YYYY-MM-DD"
  count: number;
  names: string[];
}

export interface Group {
  id: number;
  name: string;
  description: string;
  join_code: string;
  is_owner: boolean;
  members: GroupMember[];
  my_dates: string[]; // ISO dates the current user marked available
  avail: AvailDay[]; // every marked date in the group, with counts
}

export interface Notification {
  id: number;
  tone: string; // green | purple | red | blue | amber
  icon: string; // check | spark | alert | cal | clock
  text: string;
  ago: string;
  unread: boolean;
}

export interface Meeting {
  id: number;
  group_id: number | null;
  group_name: string | null;
  title: string;
  date_label: string; // "Tuesday, June 10, 2026"
  time_label: string; // "3:00 PM – 5:00 PM"
  avail_label: string;
  y: number;
  m: number; // 0-indexed month
  d: number;
  notes: string;
  members: string[]; // member display names
}
