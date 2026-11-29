export const ITEM_CATEGORIES = [
  'Electronics',
  'Cards & IDs',
  'Bags',
  'Books',
  'Keys & Wallets',
  'Accessories',
  'Clothing',
  'Other',
];

export const CAMPUS_LOCATIONS = [
  'Central Library 2nd Floor',
  'Block B Room 204',
  'Cafeteria Main Hall',
  'Innovation Lab 1st Floor',
  'Lecture Hall Complex LH-2',
  'Sports Complex Gym',
  'Main Auditorium',
  'Main Gate Security Desk',
  'Hostel Block C Courtyard',
];

export const ITEM_STATUS_FLOW = ['LOST', 'FOUND', 'CLAIMED', 'RETURNED'];

export const ALLOWED_STATUS_TRANSITIONS = {
  LOST: ['FOUND', 'CLAIMED'],
  FOUND: ['CLAIMED', 'RETURNED'],
  CLAIMED: ['RETURNED'],
  RETURNED: [],
};

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateInput(dateStr) {
  if (!dateStr) return new Date().toISOString().split('T')[0];
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return new Date().toISOString().split('T')[0];
  return date.toISOString().split('T')[0];
}

