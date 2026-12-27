export const ADMIN_OVERVIEW = {
  users: 38,
  usersDelta: '+5 this week',
  links: 197,
  linksCaption: 'Created by all users',
  clicks: 48920,
  clicksDelta: '+14.2% vs last 7 days',
  disabledLinks: 6,
  disabledCaption: 'Turned off by admins',
  platform: {
    active: 142,
    limitReached: 18,
    expired: 31,
    disabled: 6,
  },
  chart: {
    '7d': {
      yMax: 10000,
      activeIndex: 4,
      tooltipDate: 'Dec 17, 2026',
      labels: ['Dec 13', 'Dec 14', 'Dec 15', 'Dec 16', 'Dec 17', 'Dec 18', 'Dec 19'],
      values: [4000, 5300, 4700, 6900, 8420, 7500, 8200],
    },
    '30d': {
      yMax: 12000,
      activeIndex: 4,
      tooltipDate: 'Dec 17, 2026',
      labels: ['Nov 20', 'Nov 25', 'Nov 30', 'Dec 5', 'Dec 10', 'Dec 15', 'Dec 20'],
      values: [5600, 6200, 7100, 6800, 8200, 9700, 8900],
    },
    '90d': {
      yMax: 14000,
      activeIndex: 4,
      tooltipDate: 'Dec 17, 2026',
      labels: ['Oct 1', 'Oct 15', 'Nov 1', 'Nov 15', 'Dec 1', 'Dec 10', 'Dec 20'],
      values: [6200, 7800, 7300, 9100, 10800, 12000, 11500],
    },
  },
  latestLinks: [
    { id: 'spring-sale', shortUrl: 'lp.sh/spring-sale', destination: 'https://shop.example.com/collections/...', ownerInitial: 'S', ownerEmail: 'sara@example.com', status: 'active', createdAgo: '2 min ago' },
    { id: 'free-gift-now', shortUrl: 'lp.sh/free-gift-now', destination: 'https://promo-claim.example.com/claim/...', ownerInitial: 'u', ownerEmail: 'unknown@example.com', status: 'active', createdAgo: '14 min ago' },
    { id: 'club-form', shortUrl: 'lp.sh/club-form', destination: 'https://forms.example.com/member/...', ownerInitial: 'A', ownerEmail: 'amina@example.com', status: 'active', createdAgo: '41 min ago' },
    { id: 'beta-invite', shortUrl: 'lp.sh/beta-invite', destination: 'https://acme.dev/signup/early...', ownerInitial: 'L', ownerEmail: 'lina@example.com', status: 'limit_reached', createdAgo: '2 hr ago' },
    { id: 'old-promo', shortUrl: 'lp.sh/old-promo', destination: 'https://archive.example.com/archive/...', ownerInitial: 'Y', ownerEmail: 'yacine@example.com', status: 'expired', createdAgo: '5 hr ago' },
  ],
  topLinks: [
    { shortUrl: 'lp.sh/launch-26', clicks: 4284 },
    { shortUrl: 'lp.sh/ramadan', clicks: 3120 },
    { shortUrl: 'lp.sh/pricing-q4', clicks: 2764 },
    { shortUrl: 'lp.sh/spring-sale', clicks: 1950 },
    { shortUrl: 'lp.sh/docs', clicks: 1402 },
  ],
};

export async function getAdminOverview(state) {
  await new Promise((resolve) => setTimeout(resolve, 650));
  if (state === 'error') throw new Error('Could not load platform data');
  if (state === 'empty') return null;
  return ADMIN_OVERVIEW;
}

const ADMIN_LINK_TEMPLATES = [
  ['spring-sale', 'lp.sh/spring-sale', 'https://shop.example.com/spring', 'S', 'sara@example.com', 'active', 1950, 'Dec 17, 2026'],
  ['free-gift-now', 'lp.sh/free-gift-now', 'http://free-gift.example.net/claim', 'U', 'unknown@example.com', 'active', 312, 'Dec 16, 2026'],
  ['launch-26', 'lp.sh/launch-26', 'https://acme.dev/landing/intro-v5', 'ND', 'nadjib@example.com', 'active', 4284, 'Nov 12, 2026'],
  ['beta-invite', 'lp.sh/beta-invite', 'https://acme.dev/signup/beta', 'L', 'lina@example.com', 'limit_reached', 500, 'Nov 30, 2026'],
  ['old-promo', 'lp.sh/old-promo', 'https://acme.dev/archive/promo/2025', 'Y', 'yacine@example.com', 'expired', 641, 'Oct 02, 2026'],
  ['win-tphone', 'lp.sh/win-tphone', 'http://win-prize.example.org/login', 'U', 'unknown@example.com', 'disabled', 87, 'Dec 10, 2026'],
  ['club-form', 'lp.sh/club-form', 'https://forms.example.com/club-signup', 'A', 'amina@example.com', 'active', 213, 'Dec 08, 2026'],
  ['docs', 'lp.sh/docs', 'https://docs.example.com/getting-started', 'ND', 'nadjib@example.com', 'active', 1402, 'Sep 21, 2026'],
];

export const ADMIN_LINKS = Array.from({ length: 197 }, (_, index) => {
  const template = ADMIN_LINK_TEMPLATES[index % ADMIN_LINK_TEMPLATES.length];
  const suffix = index < ADMIN_LINK_TEMPLATES.length ? '' : `-${index + 1}`;
  return {
    id: `${template[0]}${suffix}`,
    shortUrl: `${template[1]}${suffix}`,
    destination: template[2],
    ownerInitial: template[3],
    ownerEmail: template[4],
    status: template[5],
    clicks: template[6] - (index > 7 ? index : 0),
    createdAt: template[7],
  };
});

export async function getAdminLinks(state) {
  await new Promise((resolve) => setTimeout(resolve, 650));
  if (state === 'error') throw new Error('Could not load links');
  if (state === 'empty') return [];
  return ADMIN_LINKS;
}

export const ADMIN_USERS = [
  ['Nadjib Dev', 'nadjib@example.com', 'Admin', 24, 6614, 'Sep 14, 2026', ['ND', '#2563EB']],
  ['Sara Benali', 'sara@example.com', 'User', 12, 3120, 'Oct 02, 2026', ['SB', '#0E7490']],
  ['Amine K.', 'amine@example.com', 'User', 9, 1204, 'Oct 20, 2026', ['AK', '#065F46']],
  ['Lina R.', 'lina@example.com', 'User', 15, 2980, 'Nov 03, 2026', ['LR', '#7C3AED']],
  ['Yacine M.', 'yacine@example.com', 'User', 6, 912, 'Nov 11, 2026', ['YM', '#C2410C']],
  ['Nour H.', 'nour@example.com', 'User', 4, 310, 'Nov 25, 2026', ['NH', '#BE185D']],
  ['Rania S.', 'rania@example.com', 'User', 7, 1045, 'Dec 01, 2026', ['RS', '#2563EB']],
  ['Karim B.', 'karim@example.com', 'User', 3, 187, 'Dec 09, 2026', ['KB', '#0E7490']],
  ['Maya T.', 'maya@example.com', 'User', 5, 824, 'Dec 10, 2026', ['MT', '#7C3AED']],
  ['Omar L.', 'omar@example.com', 'User', 8, 1430, 'Dec 11, 2026', ['OL', '#C2410C']],
  ['Ines A.', 'ines@example.com', 'User', 2, 96, 'Dec 12, 2026', ['IA', '#BE185D']],
  ['Samir D.', 'samir@example.com', 'User', 11, 2388, 'Dec 13, 2026', ['SD', '#2563EB']],
].map(([name, email, role, links, clicks, joined, [initials, color]], index) => ({
  id: `user-${index + 1}`,
  name,
  email,
  role,
  links,
  clicks,
  joined,
  initials,
  color,
}));

export async function getAdminUsers(state) {
  await new Promise((resolve) => setTimeout(resolve, 650));
  if (state === 'error') throw new Error('Could not load users');
  if (state === 'empty') return [];
  const users = [...ADMIN_USERS];
  while (users.length < 38) {
    const index = users.length + 1;
    users.push({
      id: `user-${index}`,
      name: `User ${index}`,
      email: `user${index}@example.com`,
      role: 'User',
      links: (index * 3) % 17,
      clicks: (index * 317) % 2800,
      joined: `Dec ${(index % 20) + 1}, 2026`,
      initials: `U${index}`,
      color: ['#2563EB', '#0E7490', '#7C3AED', '#C2410C'][index % 4],
    });
  }
  return users;
}
