/**
 * CSB IAS Academy catalogue — the nine subject books published by the academy
 * (as shown on csbias.com, "Comprehensive UPSC Study Materials").
 *
 * Cover art: the academy's own wrap-around cover scans in client/public/covers/academy/.
 * Each scan holds back | spine | front side by side; `wrap` gives those bands as
 * fractions of the image width, so the store can show the real front, spine and back.
 *
 * TODO(academy): price, pages, ISBN and publication date are NOT listed on
 * csbias.com — the values below are placeholders. Update them in Admin → Books.
 */

export const GUIDANCE = 'Smt. Bala Latha Madam';
export const GUIDANCE_NOTE = 'Director, CSB IAS Academy Hyderabad & Vijayawada';
export const SUBTITLE = 'For Civil Services and State Services Examinations';

// [slug, name, description, accent colour]
export const CATEGORIES: [string, string, string, string][] = [
  ['indian-polity', 'Indian Polity', 'The Constitution, Parliament, judiciary, federalism and constitutional bodies.', '#7a2335'],
  ['governance', 'Governance', 'Government policies, public administration, accountability and e-governance.', '#2d4a3e'],
  ['ancient-medieval-history', 'Indian History', 'Ancient and medieval India — civilisations, dynasties, culture and heritage.', '#6b4423'],
  ['modern-india', 'Modern India', 'Colonial rule, reform movements, the freedom struggle and independent India.', '#4a3f35'],
  ['geography', 'World & Indian Geography', 'Physical, human and economic geography of India and the world.', '#0f4c5c'],
  ['indian-economy', 'Indian Economy', 'Planning, banking, public finance, budgeting and economic development.', '#b7791f'],
  ['environment-ecology', 'Environment & Ecology', 'Ecology, biodiversity, climate change and sustainable development.', '#2f6b4a'],
  ['science-technology', 'Science & Technology', 'Space, biotechnology, IT, artificial intelligence and defence technology.', '#264653'],
  ['indian-society', 'Indian Society & Social Issues', 'Diversity, social institutions, demographic change and social justice.', '#3b2a6b'],
];

/**
 * [slug, title, subtitle, category, cover file, palette, flags (B bestseller, F featured, N new), description]
 */
export const BOOKS: [string, string, string, string, string, [string, string, string, string], string, string][] = [
  ['indian-polity', 'Indian Polity', SUBTITLE, 'indian-polity', 'Book-1-2', ['#3a1410', '#6b2418', '#e0b34a', '#fbefd9'], 'BFN',
    'The Indian Constitution, Fundamental Rights, Directive Principles, Parliament, the President and Prime Minister, the judiciary, federalism, local governance and constitutional bodies — the working of India\'s political and administrative system for Prelims and Mains.'],
  ['governance-in-india', 'Governance in India', SUBTITLE, 'governance', 'Book-2', ['#1e3a2a', '#35603f', '#f1a334', '#fbf3e4'], 'FN',
    'Government policies, public administration, accountability, transparency, citizen-centric governance, e-governance and welfare schemes — how governments frame policy and deliver services to citizens.'],
  ['indian-history', 'Indian History', 'Ancient History · Medieval India', 'ancient-medieval-history', 'Book-3', ['#2c1a0c', '#6a3f17', '#f0b13c', '#fdf1dc'], 'FN',
    'The origins of Indian civilisation, ancient kingdoms, religious movements, medieval dynasties, administration, art, architecture and socio-economic change — the historical foundations of Indian society and culture.'],
  ['history-of-modern-india', 'History of Modern India', SUBTITLE, 'modern-india', 'Book-4', ['#2a1d12', '#5b3a1f', '#e3a93c', '#fbf0dc'], 'BFN',
    'The advent of European powers, British colonial rule, socio-religious reform movements, the Indian National Movement and the emergence of independent India — the events and leaders that shaped modern India.'],
  ['world-and-indian-geography', 'World & Indian Geography', SUBTITLE, 'geography', 'Book-5', ['#10334a', '#1f5f7a', '#f28c28', '#eef6fa'], 'FN',
    'Physical, human and economic geography, climate systems, natural resources and the geographical features of India and the world — and how they influence national and global developments.'],
  ['indian-economy', 'Indian Economy', SUBTITLE, 'indian-economy', 'Book-6', ['#2b1a08', '#5c3a10', '#f2b33d', '#fff3d6'], 'BFN',
    'Fundamental economic concepts, planning, banking, public finance, agriculture, industry, infrastructure, budgeting, taxation and recent economic developments in India.'],
  ['environment', 'Environment', SUBTITLE, 'environment-ecology', 'Book-7', ['#1d2a14', '#3c5a22', '#9fd15a', '#f3f8ea'], 'BFN',
    'Ecology, biodiversity, environmental conservation, climate change, pollution, sustainable development and environmental governance — with the global initiatives that protect natural resources.'],
  ['science-and-technology', 'Science and Technology', SUBTITLE, 'science-technology', 'Book-8', ['#0e1c33', '#1d3a66', '#f3a63b', '#eef3fb'], 'FN',
    'The latest in space research, biotechnology, information technology, artificial intelligence, cybersecurity and defence technology — and the role of science in national development.'],
  ['indian-society', 'Indian Society', SUBTITLE, 'indian-society', 'Book-9', ['#3a1612', '#7a2b20', '#f0a637', '#fff2e2'], 'N',
    'The salient features of Indian society, diversity, social institutions, demographic trends, poverty, inequality, women\'s issues, education, health, urbanisation and social justice.'],
];

// Placeholder commercial details — replace with the academy's real values.
export const PLACEHOLDER = { price: 499, discountPrice: null, pages: 300, publishedAt: '2026-06-01', format: 'Paperback', stock: 50 };

export const PASSAGES: Record<string, string[]> = {
  'indian-polity': [
    'The Constitution of India is not merely a legal document; it is the framework through which a diverse nation agreed to govern itself. Every institution studied in this book draws its authority, and its limits, from its pages.',
    'For the aspirant, the first task is to understand structure before detail. Learn how the three organs of the state are arranged, how power is divided between the Union and the states, and where the citizen stands in relation to both.',
    'Each chapter ends with previous-year questions from the Preliminary and Main examinations. Attempt them before reading the explanations — the habit of recall is what turns reading into preparation.',
  ],
  governance: [
    'Good governance is the bridge between policy and the citizen. A law achieves little until it is implemented fairly, transparently and on time — and that is where the study of governance begins.',
    'This chapter introduces the core ideas: accountability, transparency, participation and responsiveness. Keep a notebook of recent examples for each; examiners reward answers that connect principle to practice.',
    'Read every welfare scheme with three questions in mind: who it serves, how it is delivered, and how its success is measured.',
  ],
  'ancient-medieval-history': [
    'The story of ancient India begins long before written records, in the planned cities of the Indus Valley with their granaries, drains and standardised bricks. Their quiet sophistication still surprises historians.',
    'As you read, build a timeline. Dynasties, religious movements and cultural achievements are far easier to remember when you can see what came before and after each one.',
    'Art and culture questions often appear in Prelims. Pay close attention to architectural styles, schools of painting and the patrons associated with them.',
  ],
  'modern-india': [
    'When European trading companies first arrived on Indian shores, few could have imagined that one of them would one day govern the subcontinent. Understanding how that happened is the starting point of modern Indian history.',
    'The freedom struggle was not a single movement but a series of phases, each with its own leaders, methods and goals. Learn to compare them — Mains questions frequently ask you to evaluate continuity and change.',
    'Alongside political events, follow the social reformers whose ideas changed Indian society. Their work laid the foundations for many of the values later written into the Constitution.',
  ],
  geography: [
    'Geography is the study of where things are and why they are there. It links the physical world — mountains, rivers, climate — to the human world of settlements, agriculture and industry.',
    'Keep an atlas beside you as you read. Every concept in this chapter becomes clearer, and far easier to remember, when you can locate it on a map.',
    'Questions on places in the news are a regular feature of the Preliminary Examination. Mark them on an outline map as you go.',
  ],
  'indian-economy': [
    'Economics can feel intimidating, but its central question is simple: how does a society use limited resources to meet unlimited needs? Every policy you will study is an answer to some part of that question.',
    'We begin with basic concepts — national income, inflation, money and banking — before moving to planning, public finance and the external sector. Master the vocabulary first; the analysis follows naturally.',
    'Link every topic to current data. The Economic Survey and the Union Budget are the two documents examiners expect you to know well.',
  ],
  'environment-ecology': [
    'Environment is one of the most dynamic areas of the syllabus. New species, protected areas, treaties and reports appear in the news every month, and the examination reflects that.',
    'Start with the fundamentals of ecology: ecosystems, food chains, energy flow and biodiversity. Without these, current environmental issues become a list of facts instead of a connected story.',
    'Revise conventions, organisations and protected areas regularly — they are among the most frequently tested details.',
  ],
  'science-technology': [
    'Science and technology questions are rarely about formulas. They test whether you understand how a technology works, why it matters and what it means for society and governance.',
    'Each chapter begins with the basic science and then moves to applications in space, health, defence and the digital economy. Read the basics carefully; they make every news story easier to follow.',
    'Keep a running list of missions, launches and new technologies that appear in the news, and connect each one back to the concepts explained here.',
  ],
  'indian-society': [
    'Indian society is remarkable for its diversity of languages, religions, regions and ways of life. Understanding this diversity, and the forces of change acting upon it, is central to General Studies Paper I.',
    'In Mains answers, balance is everything. Present multiple perspectives, support them with data and examples, and conclude with constructive, practical suggestions.',
    'Social issues are best studied alongside current events. Connect each topic here to a recent report, scheme or judgement.',
  ],
};

export const SAMPLE_FRAME = {
  dedication: 'Dedicated to every aspirant who dreams of serving the nation.',
  contents: 'I. Foundations\nII. Core Concepts\nIII. Previous Year Questions\nIV. Practice Questions\nV. Answer Writing',
};

export const SETTINGS = {
  heroFeatured: 'indian-polity',
  bookOfTheDay: 'history-of-modern-india',
};

/** Where each band sits in the wrap-around scans (fractions of image width). */
export const WRAP = { back: [0, 0.466] as [number, number], spine: [0.471, 0.532] as [number, number], front: [0.537, 1] as [number, number] };
export const coverSrc = (file: string) => `/covers/academy/${file}.jpg`;
