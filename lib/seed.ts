import { query } from "./db";

/**
 * Seeds a newly-registered user with the TECHNO100 deck's demo content so the
 * app looks exactly like the mockup on first login. "EJ" is the self member and
 * takes the new user's real name; the other people stay fixed.
 */
export async function seedUser(uid: number, fullName: string) {
  // --- Groups (+ members) ---
  const groups: { name: string; desc: string; members: [string, string, boolean][] }[] = [
    {
      name: "Research Project Group",
      desc: "TECHNO100 · Research",
      members: [["EJ", fullName, true], ["JS", "John Smith", false], ["SW", "Sarah Williams", false], ["MB", "Michael Brown", false]],
    },
    {
      name: "Finals Study Group",
      desc: "Accounting reviewers",
      members: [["EJ", fullName, true], ["SW", "Sarah Williams", false], ["AR", "Ava Reyes", false], ["LC", "Liam Cruz", false]],
    },
    {
      name: "Marketing Team",
      desc: "Case study · MKTG 21",
      members: [["EJ", fullName, true], ["MB", "Michael Brown", false], ["MS", "Mia Santos", false]],
    },
  ];

  let firstGroupId: number | null = null;
  for (const g of groups) {
    const [row] = await query<{ id: number }>(
      "INSERT INTO planorama.groups (user_id, name, description) VALUES ($1,$2,$3) RETURNING id",
      [uid, g.name, g.desc]
    );
    if (firstGroupId === null) firstGroupId = row.id;
    let order = 0;
    for (const [key, name, self] of g.members) {
      await query(
        "INSERT INTO planorama.group_members (group_id, member_key, name, is_self, sort_order) VALUES ($1,$2,$3,$4,$5)",
        [row.id, key, name, self, order++]
      );
    }
  }

  // --- Tasks (deck's 3 / 8 completed) ---
  const tasks: [string, string, boolean, boolean][] = [
    ["Prepare slides for meeting", "Today", true, false],
    ["Read Chapter 4", "Tomorrow", false, false],
    ["Submit Math Assignment", "May 20", false, false],
    ["Review Research Paper", "May 22", false, false],
    ["Practice Presentation", "May 24", false, false],
    ["Email Prof. Ramos the topic list", "May 13", false, true],
    ["Outline research introduction", "May 12", false, true],
    ["Book library room for study group", "May 10", false, true],
  ];
  for (const [title, due, today, done] of tasks) {
    await query(
      "INSERT INTO planorama.tasks (user_id, title, due_label, is_today, completed) VALUES ($1,$2,$3,$4,$5)",
      [uid, title, due, today, done]
    );
  }

  // --- Notifications (inserted oldest-first; API returns newest-first by id) ---
  const notifs: [string, string, string, string, boolean][] = [
    ["amber", "clock", "“Library Study” starts in 30 minutes.", "3d ago", false],
    ["blue", "cal", "Sarah Williams shared her class schedule with you.", "2d ago", false],
    ["red", "alert", "Reminder: Research Proposal is due Jun 15.", "1d ago", true],
    ["purple", "spark", "New best-time suggestions are ready for Research Project Group.", "5h ago", true],
    ["green", "check", "John Smith accepted your invite to “Research Project Meeting”.", "2h ago", true],
  ];
  for (const [tone, icon, text, ago, unread] of notifs) {
    await query(
      "INSERT INTO planorama.notifications (user_id, tone, icon, text, ago, unread) VALUES ($1,$2,$3,$4,$5,$6)",
      [uid, tone, icon, text, ago, unread]
    );
  }

  // --- Default scheduled meeting (deck's confirmed meeting) ---
  await query(
    `INSERT INTO planorama.meetings
       (user_id, group_id, title, date_label, time_label, avail_label, y, m, d, members)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      uid,
      firstGroupId,
      "Research Project Meeting",
      "Tuesday, June 10, 2026",
      "3:00 PM – 5:00 PM",
      "4/4 members available",
      2026,
      5,
      10,
      JSON.stringify(["EJ", "JS", "SW", "MB"]),
    ]
  );
}
