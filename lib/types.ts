export interface User {
  id: number;
  full_name: string;
  email: string;
  course: string;
  week_start: number; // 0 = Sunday, 1 = Monday
  notif_email: boolean;
  notif_push: boolean;
}

export interface Task {
  id: number;
  title: string;
  due_label: string;
  is_today: boolean;
  completed: boolean;
}

export interface GroupMember {
  member_key: string; // e.g. "EJ"
  name: string;
  is_self: boolean;
}

export interface Group {
  id: number;
  name: string;
  description: string;
  members: GroupMember[];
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
  title: string;
  date_label: string; // "Tuesday, June 10, 2026"
  time_label: string; // "3:00 PM – 5:00 PM"
  avail_label: string;
  y: number;
  m: number; // 0-indexed month
  d: number;
  notes: string;
  members: string[]; // member keys
}
