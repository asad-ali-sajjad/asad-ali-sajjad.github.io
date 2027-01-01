/* Visual & editorial presentation layer (untouched by sync_github.py) */
export const UI_PROFILE = {
  name: 'Asad Ali Sajjad',
  roleSubtitle: 'Software and AI developer',
  github: 'https://github.com/asad-ali-sajjad',
  linkedin: 'https://www.linkedin.com/in/asad-ali-sajjad',
  photo: 'https://github.com/asad-ali-sajjad.png', // set '' to hide avatar
  resume: '',    // e.g. 'Asad-Ali-Sajjad-CV.pdf'
  education: '', // e.g. 'BS Computer Science, 2027'
  contributions: 100
};

export const LANG_PALETTE = {
  JavaScript: '#f4b400',
  HTML: '#ec5fa3',
  'Jupyter Notebook': '#f05d44',
  PHP: '#6847f5',
  CSS: '#2f9cf0',
  TypeScript: '#1f58c7',
  Python: '#18b88a',
  'C++': '#a855f7',
  Java: '#a4622b',
  TSQL: '#e07a12',
  PLpgSQL: '#0e94a8',
  Batchfile: '#7c8594',
  PowerShell: '#3b82f6',
  Shell: '#64607d',
  Other: '#8b85a8'
};

export const TOOLBOX_GROUPS = [
  ['Frontend', '#e2dafc', ['TypeScript', 'JavaScript', 'React', 'Next.js 15', 'Vite', 'Tailwind CSS', 'Bootstrap 5', 'HTML', 'CSS']],
  ['AI and ML', '#c9f2e3', ['Python', 'PyTorch', 'Torchvision', 'TensorFlow', 'Keras', 'Streamlit', 'Jupyter Notebook', 'FastAPI']],
  ['Backend and data', '#ffd6ce', ['Node.js', 'Express', 'Socket.IO', 'PHP 8', 'PostgreSQL', 'Prisma 6', 'MySQL 8', 'MongoDB', 'T-SQL']],
  ['Systems and delivery', '#fae5a6', ['C++', 'Data Structures', 'localStorage', 'GitHub Pages']],
  ['Other tools', '#cfe8fc', ['Git', 'GitHub', 'VS Code', 'Linux', 'Windows']]
];

export const VALUES = [
  {
    bg: '#e4defc',
    dot: '#6847f5',
    title: 'Make it useful',
    desc: 'Start from a real problem, from clinic queues to exam revision.'
  },
  {
    bg: '#cbf2e4',
    dot: '#18b88a',
    title: 'Protect the data',
    desc: 'Put the important rules in constraints, triggers and transactions.'
  },
  {
    bg: '#ffd7cf',
    dot: '#f05d44',
    title: 'Make it clear',
    desc: 'Build interfaces that show people what’s happening and why.'
  }
];

/* Per-slug visual presentation for featured projects */
export const PROJECT_UI = {
  'mediai-care': {
    title: 'MediAI Care',
    color: 'violet',
    art: 'booking',
    artBadge: 'DB Lock',
    demoLabel: 'Live app',
    path: [
      'Patient requests a slot',
      'PostgreSQL checks its guards',
      'The booking is saved exactly once'
    ]
  },
  'plant-disease-diagnostic-system': {
    title: 'FloraScan AI',
    color: 'mint',
    art: 'scan',
    artBadge: '65% Gate',
    demoLabel: 'Project site',
    path: [
      'Upload a leaf photo',
      'Two models score it',
      'Under 65% it says Unrecognized'
    ]
  },
  'rnn-vs-bilstm-tweet-sentiment': {
    title: 'RNN vs. BiLSTM Sentiment',
    color: 'sky',
    art: 'sentiment',
    artBadge: 'Float32',
    demoLabel: 'Live studio',
    path: [
      'Type or pick a tweet in browser',
      'Pure-JS Float32 engine runs 3 models',
      'Compare BiLSTM, LSTM & RNN scores'
    ]
  },
  'reviseloop': {
    title: 'ReviseLoop',
    color: 'sun',
    art: 'quiz',
    artBadge: 'Active Recall',
    demoLabel: 'Live app',
    path: [
      'Pick a subject',
      'Practise or sit a mock exam',
      'Review what you missed'
    ]
  },
  'clinic-appointment-system': {
    title: 'Clinic Appointments',
    color: 'coral',
    art: 'ticket',
    artBadge: 'Slots + Cron',
    path: [
      'Patient picks a doctor',
      'The engine finds free slots',
      'Email confirms, cron reminds'
    ]
  },
  'bank-management-system': {
    title: 'Bank Management',
    color: 'violet',
    art: 'tree',
    artBadge: 'BST + C++',
    path: [
      'Admin or user signs in',
      'Linked list, BST and stack do the work',
      'State saves to text files'
    ]
  },
  'json-reader': {
    title: 'JSON Reader',
    color: 'sky',
    art: 'json',
    artBadge: 'Zero-Upload',
    demoLabel: 'Live app',
    path: [
      'Paste or drop raw JSON',
      'Schema shapes cards & tables',
      'Filter and inspect locally'
    ]
  },
  'library-management-system-sql': {
    title: 'Library Database',
    color: 'pink',
    art: 'tables',
    artBadge: 'ACID Tx',
    path: [
      'Member borrows a book',
      'Procedure and trigger apply the rules',
      'Transaction commits or rolls back'
    ]
  },
  'dev-tools-cli': {
    title: 'Dev Tools CLI',
    color: 'sun',
    art: 'cli',
    artBadge: '0 Deps',
    demoLabel: 'Docs site',
    path: [
      'Run from Path.cwd() or Windows shims',
      'Core guards block unsafe roots & secrets',
      'Output zips, trees, bundles & audits'
    ]
  },
  'glimpse': {
    title: 'Glimpse',
    color: 'mint',
    art: 'feed',
    artBadge: 'RLS Feed',
    demoLabel: 'Live app',
    path: [
      'Sign in with Supabase Auth',
      'Upload photo or video post',
      'Browse chronological RLS feed'
    ]
  },
  'business-nexus-frontend': {
    title: 'Business Nexus',
    color: 'sky',
    art: 'chat',
    artBadge: 'Live Match',
    demoLabel: 'Live app',
    path: [
      'Investor discovers a startup',
      'Sends a collaboration request',
      'They chat in real time'
    ]
  },
  'business-nexus-backend': {
    title: 'Business Nexus API',
    color: 'coral',
    art: 'api',
    artBadge: 'REST + WS',
    path: [
      'Client authenticates via REST',
      'Mongoose validates roles & requests',
      'Socket.IO relays live messages'
    ]
  }
};

const FALLBACK_COLORS = ['violet', 'mint', 'sun', 'sky', 'coral', 'pink'];

export function getProjectUI(project, index = 0) {
  const slug = String(project?.slug || project?.name || `project-${index}`);
  const custom = PROJECT_UI[slug] || {};
  const fallbackTitle = slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    title: custom.title || fallbackTitle,
    color: custom.color || FALLBACK_COLORS[index % FALLBACK_COLORS.length],
    art: custom.art || 'tables',
    artBadge: custom.artBadge || '',
    demoLabel: custom.demoLabel || 'Live demo',
    path: custom.path || []
  };
}

export function formatStatus(status) {
  const map = { active: 'Active', completed: 'Completed', wip: 'In progress' };
  return map[status] || status || 'Active';
}