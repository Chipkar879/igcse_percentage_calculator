// 2027 topic lists. Each topic is [id, name, papers], where papers are indexes into SUBJECTS[sid].comps.
export const SRC = {
  maths: 'Cambridge IGCSE Mathematics 0580 (Extended), syllabus for 2025 to 2027',
  sci: 'Cambridge IGCSE Combined Science 0653, syllabus for 2025 to 2027',
  esl: 'Cambridge IGCSE English as a Second Language 0510, syllabus for 2027 to 2029',
  ent: 'Cambridge IGCSE Enterprise 0454, syllabus for 2027',
  hindi: 'Cambridge IGCSE Hindi as a Second Language 0549, for exams from 2027',
  gp: 'Cambridge IGCSE Global Perspectives 0457, syllabus for 2025 to 2027',
  art: 'Cambridge IGCSE Art & Design 0400, syllabus for 2027',
};

const B = [0, 1];

export const SYLLABUS = {
  maths: [
    { g: 'Number', t: [['m1', 'Types of number, HCF and LCM', B], ['m2', 'Sets and Venn diagrams', B], ['m3', 'Fractions, decimals and percentages', B], ['m4', 'Ratio, proportion and rates', B], ['m5', 'Indices, standard form and surds', B], ['m6', 'Estimation and bounds', B], ['m7', 'Compound interest, growth and decay', B]] },
    { g: 'Algebra and graphs', t: [['m8', 'Expanding, factorising and algebraic fractions', B], ['m9', 'Linear, simultaneous and quadratic equations', B], ['m10', 'Inequalities', B], ['m11', 'Sequences and nth term', B], ['m12', 'Direct and inverse proportion', B], ['m13', 'Functions: composite and inverse', B], ['m14', 'Graphs of functions and gradients', B], ['m15', 'Differentiation', B]] },
    { g: 'Coordinate geometry', t: [['m16', 'Straight lines: gradient and equations', B]] },
    { g: 'Geometry and measures', t: [['m17', 'Angle rules, polygons and circle theorems', B], ['m18', 'Similarity and congruence', B], ['m19', 'Area, volume, arcs and sectors', B], ['m20', 'Bearings, scale drawings and constructions', B]] },
    { g: 'Trigonometry', t: [['m21', 'Right-angled trigonometry and exact values', B], ['m22', 'Sine rule, cosine rule and area of a triangle', B], ['m23', 'Trig graphs and 3D problems', B]] },
    { g: 'Transformations and vectors', t: [['m24', 'Transformations', B], ['m25', 'Vectors', B]] },
    { g: 'Probability and statistics', t: [['m26', 'Probability: tree diagrams and conditional', B], ['m27', 'Averages and frequency tables', B], ['m28', 'Histograms and cumulative frequency', B], ['m29', 'Scatter graphs, stem-and-leaf and correlation', B]] },
  ],
  sci: [
    { g: 'Biology', t: [['s1', 'Characteristics of living organisms', B], ['s2', 'Cells', B], ['s3', 'Movement into and out of cells', B], ['s4', 'Biological molecules', B], ['s5', 'Enzymes', B], ['s6', 'Plant nutrition', B], ['s7', 'Human nutrition', B], ['s8', 'Transport in plants', B], ['s9', 'Transport in animals', B], ['s10', 'Diseases and immunity', B], ['s11', 'Gas exchange in humans', B], ['s12', 'Respiration', B], ['s13', 'Drugs', B], ['s14', 'Reproduction', B], ['s15', 'Organisms and their environment', B], ['s16', 'Human influences on ecosystems', B]] },
    { g: 'Chemistry', t: [['s17', 'States of matter', B], ['s18', 'Atoms, elements and compounds', B], ['s19', 'Stoichiometry and the mole', B], ['s20', 'Electrochemistry', B], ['s21', 'Chemical energetics', B], ['s22', 'Chemical reactions and rates', B], ['s23', 'Acids, bases and salts', B], ['s24', 'The Periodic Table', B], ['s25', 'Metals', B], ['s26', 'Chemistry of the environment', B], ['s27', 'Organic chemistry', B], ['s28', 'Experimental techniques and chemical analysis', [0, 1, 2]]] },
    { g: 'Physics', t: [['s29', 'Motion, forces and energy', B], ['s30', 'Thermal physics', B], ['s31', 'Waves', B], ['s32', 'Electricity', B], ['s33', 'Space physics', B]] },
    { g: 'Practical skills', t: [['s34', 'Planning and carrying out experiments', [2]], ['s35', 'Tables, graphs and conclusions', [2]], ['s36', 'Evaluating methods and errors', [2]]] },
  ],
  esl: [
    { g: 'Reading', t: [['e1', 'Finding specific facts', [0]], ['e2', 'Understanding detail and main ideas', [0]], ['e3', 'Opinions, attitudes and inference', [0]], ['e4', 'Selecting and organising information', [0]]] },
    { g: 'Writing', t: [['e5', 'Informal email (120 to 160 words)', [0]], ['e6', 'Formal or semi-formal piece (120 to 160 words)', [0]], ['e7', 'Grammar and punctuation', [0]], ['e8', 'Vocabulary and spelling', [0]], ['e9', 'Planning and checking your writing', [0]]] },
    { g: 'Listening', t: [['e10', 'Listening for specific information', [1]], ['e11', 'Gist and main ideas', [1]], ['e12', 'Opinions and attitudes', [1]], ['e13', 'Predicting answers before you listen', [1]]] },
  ],
  ent: [
    { g: 'Enterprise basics', t: [['n1', 'What enterprise is and who the stakeholders are', [0]], ['n2', 'Being enterprising at school and at home', [0]], ['n3', 'The six-stage enterprise process', [0, 1]], ['n4', 'Types of business organisation', [0]], ['n5', 'Enterprise skills and entrepreneur behaviours', [0, 1]]] },
    { g: 'Opportunities, risk and ethics', t: [['n6', 'How opportunities arise', [0]], ['n7', 'Risk: SWOT, PEST and attitudes to risk', [0, 1]], ['n8', 'Legal obligations', [0]], ['n9', 'Ethical considerations', [0]], ['n10', 'Negotiation: plan, conduct, measure', [0, 1]]] },
    { g: 'Finance', t: [['n11', 'Sources of finance', [0, 1]], ['n12', 'Trade credit', [0]], ['n13', 'Cash flow, break-even and income statement', [0]], ['n14', 'Financial records and budgets', [0]]] },
    { g: 'Planning and markets', t: [['n15', 'Business objectives and aims', [0]], ['n16', 'Action plans', [0, 1]], ['n17', 'Business plans', [0]], ['n18', 'Purpose of marketing and market research', [0]], ['n19', 'Customer retention', [0]], ['n20', 'Marketing communications', [0, 1]], ['n21', 'Help and support for enterprise', [0]]] },
    { g: 'Communication', t: [['n22', 'Formal and informal communication', [0, 1]], ['n23', 'Meetings and presentations', [0, 1]]] },
    { g: 'Coursework tasks', t: [['n24', 'Task 1: choosing a project (about 1200 words)', [1]], ['n25', 'Task 2a: managing problems in the action plan', [1]], ['n26', 'Task 2b: finance or marketing plan and presentation', [1]], ['n27', 'Task 3: using five enterprise skills, with a negotiation', [1]], ['n28', 'Task 4: evaluation report (about 1500 words)', [1]]] },
    { g: 'Case study paper', t: [['n29', 'Reading the pre-release case study', [0]], ['n30', 'Calculations on the case study data', [0]], ['n31', 'Long answers: analyse and evaluate', [0]]] },
  ],
  hindi: [
    { g: 'Reading', t: [['h1', 'Reading for facts', [0]], ['h2', 'Information transfer and note-making', [0]], ['h3', 'Opinions, tone and meaning', [0]]] },
    { g: 'Writing', t: [['h4', 'Short writing task', [0]], ['h5', 'Extended writing: letter, article, essay', [0]], ['h6', 'Vocabulary and grammar accuracy', [0]]] },
    { g: 'Listening', t: [['h7', 'Listening for details', [1]], ['h8', "Gist and the speaker's attitude", [1]]] },
  ],
  gp: [
    { g: 'Written exam skills', t: [['g1', 'Identifying perspectives in sources', [0]], ['g2', 'Comparing arguments and evidence', [0]], ['g3', 'Evaluating sources and reliability', [0]], ['g4', 'Causes, consequences and courses of action', [0]], ['g5', 'Writing a balanced, reasoned answer', [0]]] },
    { g: 'Individual report', t: [['g6', 'A research question with global significance', [2]], ['g7', 'Research and source evaluation', [2]], ['g8', 'Personal, local and global perspectives', [2]], ['g9', 'Courses of action and conclusion', [2]], ['g10', 'Reflection', [2]], ['g11', 'Structure, word count and referencing', [2]]] },
    { g: 'Team project', t: [['g12', 'Planning and research as a team', [1]], ['g13', 'Evidence of action', [1]], ['g14', 'Collaboration and communication', [1]], ['g15', 'Your reflective paper', [1]]] },
  ],
  art: [
    { g: 'The four skills', t: [['a1', 'Record: observations and ideas', [0, 1]], ['a2', 'Explore: media, materials and artists', [0, 1]], ['a3', 'Develop and refine your ideas', [0, 1]], ['a4', 'Present a personal, informed response', [0, 1]]] },
    { g: 'Coursework', t: [['a5', 'Supporting studies (up to 4 A2 sheets)', [0]], ['a6', 'Final outcome (1 A2 sheet)', [0]]] },
    { g: 'Externally set assignment', t: [['a7', 'Choosing a question and planning', [1]], ['a8', 'Preparatory studies', [1]], ['a9', 'The timed test', [1]]] },
  ],
};