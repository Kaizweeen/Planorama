// Fixed demo roster (mock people, not real accounts). "EJ" is always the
// signed-in user and takes their real name, so it lives outside this map.
export const PEOPLE: Record<string, { name: string }> = {
  JS: { name: "John Smith" },
  SW: { name: "Sarah Williams" },
  MB: { name: "Michael Brown" },
  AR: { name: "Ava Reyes" },
  LC: { name: "Liam Cruz" },
  MS: { name: "Mia Santos" },
};

export const SELF_KEY = "EJ";

export function memberName(key: string, selfName: string): string {
  return key === SELF_KEY ? selfName : PEOPLE[key]?.name ?? key;
}
