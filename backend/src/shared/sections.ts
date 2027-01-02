/**
 * The parts of the Admin Panel a role can have access to. Every Admin route belongs to one of them (see src/server/http.ts),
 * and the menu and the pages use the same names. `null` means that this level makes no sense.
 */
export const SECTIONS = {
  people: { group: 'People', label: 'Parents and players', see: 'Contact details, notes and emergency contacts', change: 'Add, edit and switch off parents and players' },
  coaches: { group: 'People', label: 'Coaches', see: 'Coaches and their contact details', change: 'Add, edit and switch off coaches' },
  plans: { group: 'Memberships', label: 'Plans', see: 'Plans and prices', change: 'Add plans and change prices' },
  orders: { group: 'Memberships', label: 'Sold on the website', see: 'Membership forms from the website, with medical notes', change: 'Change their status' },
  requests: { group: 'Website and app', label: 'Free session requests', see: 'Requests from new players', change: 'Change status and notes' },
  content: { group: 'Website and app', label: 'Website and app texts', see: 'Texts and contact details', change: 'Change texts and contact details' },
  lists: { group: 'Settings', label: 'Sports and locations', see: 'The lists of sports and locations', change: 'Add and change sports and locations' },
} as const satisfies Record<string, { group: string; label: string; see: string | null; change: string | null }>;

export type Section = keyof typeof SECTIONS;
export type Level = 'see' | 'change';
export type RoleAccess = Partial<Record<Section, Level>>;

/** The user of the Admin Panel who is logged in. */
export type Me = { id: number; name: string; email: string; role: string; is_full: boolean; access: RoleAccess };
