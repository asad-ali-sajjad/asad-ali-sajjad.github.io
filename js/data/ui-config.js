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
  JavaScript: '#ffca3a',
  HTML: '#ff7ab8',
  'Jupyter Notebook': '#ff7059',
  PHP: '#7658ff',
  CSS: '#55b8ff',
  TypeScript: '#2866cf',
  Python: '#3ed6a8',
  'C++': '#bd6cff',
  Java: '#b8753e',
  TSQL: '#f08b20',
  PLpgSQL: '#18a8b8',
  Shell: '#77728f'
};

export const TOOLBOX_GROUPS = [
  ['Frontend', '#e7e1ff', ['TypeScript', 'JavaScript', 'React', 'Next.js 15', 'Vite', 'Tailwind CSS', 'Bootstrap 5', 'HTML', 'CSS']],
  ['AI and ML', '#d3f6e9', ['Python', 'PyTorch', 'Torchvision', 'TensorFlow', 'Keras', 'Streamlit', 'Jupyter Notebook', 'FastAPI']],
  ['Backend and data', '#ffded7', ['Node.js', 'Express', 'Socket.IO', 'PHP 8', 'PostgreSQL', 'Prisma 6', 'MySQL 8', 'MongoDB', 'T-SQL']],
  ['Systems and delivery', '#ffefb8', ['C++', 'Data Structures', 'localStorage', 'GitHub Pages']],
  ['Other tools', '#d9efff', ['Git', 'GitHub', 'VS Code', 'Linux', 'Windows']]
];

export const VALUES = [
  {
    bg: '#e9e4ff',
    dot: '#7658ff',
    title: 'Make it useful',
    desc: 'Start from a real problem, from clinic queues to exam revision.'
  },
  {
    bg: '#d6f7eb',
    dot: '#35cf9f',
    title: 'Protect the data',
    desc: 'Put the important rules in constraints, triggers and transactions.'
  },
  {
    bg: '#ffe0da',
    dot: '#ff7059',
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
    path: [
      'Client authenticates via REST',
      'Mongoose validates roles & requests',
      'Socket.IO relays live messages'
    ]
  }
};

const FALLBACK_COLORS = ['violet', 'mint', 'sun', 'sky', 'coral', 'pink'];

export function getProjectUI(project, index = 0) {
  const custom = PROJECT_UI[project.slug] || {};
  const fallbackTitle = project.slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return {
    title: custom.title || fallbackTitle,
    color: custom.color || FALLBACK_COLORS[index % FALLBACK_COLORS.length],
    art: custom.art || 'tables',
    demoLabel: custom.demoLabel || 'Live demo',
    path: custom.path || []
  };
}

export function formatStatus(status) {
  const map = { active: 'Active', completed: 'Completed', wip: 'In progress' };
  return map[status] || status || 'Active';
}