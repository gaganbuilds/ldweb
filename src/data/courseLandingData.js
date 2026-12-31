const VERIFIED_INSTRUCTORS = {
  gagan: {
    id: 'gagan-k-m',
    name: 'Gagan K M',
    initials: 'GK',
    photo: null,
    role: 'AI Trainer & Developer · Co-founder & CEO, LearnDepth Academy'
  },
  hemantha: {
    id: 'hemantha-s',
    name: 'Hemantha S',
    initials: 'HS',
    photo: null,
    role: 'Data Scientist, R&D, Ericsson · Mentor @ LearnDepth Academy'
  }
};

export const courseLandingData = {
  'python-full-stack-development': {
    slug: 'python-full-stack-development',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'Development',
    titlePrefix: 'Python ',
    titleHighlight: 'Full Stack',
    titleSuffix: ' Development',
    fullTitle: 'Python Full Stack Development',
    seoTitle: 'Python Full Stack Development Course | LearnDepth Academy',
    description:
      'Master Python, backend APIs, databases, and modern frontend development to build production-ready web applications from scratch.',
    difficulty: 'Beginner to Intermediate',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '6 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: [
      'Python',
      'Django / FastAPI',
      'React',
      'PostgreSQL',
      'REST APIs',
      'Git'
    ],
    introHeading: 'Build Complete Web Applications with Python & React',
    detailedDescription:
      'Modern software products rely on seamless integration between scalable backend APIs, relational databases, and responsive user interfaces. In this Python Full Stack Development course, you will progress from core Python programming and object-oriented design to building RESTful backends with Django and FastAPI, modeling relational data in PostgreSQL, and crafting interactive frontends with React. Along the way, you will containerize services with Docker, manage code with Git, and deploy real-world full stack projects.',
    learningOutcomes: [
      { verb: 'Write', text: 'clean, modular Python code using functions, OOP, and modern best practices.' },
      { verb: 'Build', text: 'scalable REST APIs and backend services using Django and FastAPI.' },
      { verb: 'Design', text: 'relational database schemas and write efficient queries in PostgreSQL.' },
      { verb: 'Develop', text: 'responsive, component-driven user interfaces with React and modern CSS.' },
      { verb: 'Integrate', text: 'authentication, API endpoints, and state management across frontend and backend.' },
      { verb: 'Deploy', text: 'and version-control production-ready applications using Git and Docker.' }
    ],
    prerequisites: null,
    tools: [
      { name: 'Python', deviconClass: 'devicon-python-plain colored' },
      { name: 'Django', deviconClass: 'devicon-django-plain colored' },
      { name: 'FastAPI', deviconClass: 'devicon-fastapi-plain colored' },
      { name: 'PostgreSQL', deviconClass: 'devicon-postgresql-plain colored' },
      { name: 'Git', deviconClass: 'devicon-git-plain colored' },
      { name: 'Docker', deviconClass: 'devicon-docker-plain colored' }
    ],
    modules: [
      {
        number: 1,
        title: 'Python Foundations & Object-Oriented Programming',
        lessons: [
          {
            title: 'Core Python & Data Structures',
            description:
              'Master variables, control flow, functions, lists, dictionaries, and clean Pythonic patterns for backend engineering.'
          },
          {
            title: 'Object-Oriented Design & Modules',
            description:
              'Structure maintainable applications using classes, inheritance, virtual environments, and package management.'
          },
          {
            title: 'Error Handling & File Workflows',
            description:
              'Write resilient code with exception handling, logging, JSON processing, and automated unit tests.'
          }
        ]
      },
      {
        number: 2,
        title: 'Backend APIs with Django, FastAPI & PostgreSQL',
        lessons: [
          {
            title: 'Relational Modeling & SQL Foundations',
            description:
              'Design normalized PostgreSQL schemas, relationships, migrations, and indexed queries.'
          },
          {
            title: 'RESTful APIs & Authentication',
            description:
              'Build secure CRUD endpoints, request validation, and token-based authentication using Django and FastAPI.'
          }
        ]
      },
      {
        number: 3,
        title: 'Modern React Frontend & Deployment',
        lessons: [
          {
            title: 'Component Architecture & State Management',
            description:
              'Create responsive React interfaces with hooks, routing, and clean API integration.'
          },
          {
            title: 'Git Workflows & Docker Deployment',
            description:
              'Containerize full stack applications with Docker and deploy production builds.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Python Full Stack Developer', href: '/courses/python-full-stack-development', certified: true },
      { title: 'Full Stack Development Program', href: '/programs/full-stack-development', certified: true },
      { title: 'Python Programming', href: '/courses/python', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' },
      { title: 'Project Starter Kits', subtitle: 'Included inside course modules', href: null },
      { title: 'Python & API Reference Guide', subtitle: 'Included inside course modules', href: null }
    ],
    topics: ['Full Stack Development', 'Backend Engineering'],
    proPlus: {
      title: 'Python Full Stack Pro+',
      subtitle: 'Live development sessions · 1:1 developer mentorship · Full-stack portfolio & placement prep',
      thumbnailIconClass: 'devicon-python-plain',
      benefits: [
        'Live development sessions',
        '1:1 developer mentorship',
        'Placement & interview preparation',
        'Full-stack portfolio projects'
      ]
    },
    certificate: {
      courseName: 'Python Full Stack Development',
      statement:
        'has successfully completed the hands-on program in Python Full Stack Development, demonstrating proficiency in backend APIs, databases, and modern frontend engineering.'
    },
    enrollment: {
      programId: 'full-stack-development',
      programName: 'Python Full Stack Development'
    }
  },
  'introduction-to-sql': {
    slug: 'introduction-to-sql',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'Data & Databases',
    titlePrefix: 'Introduction to ',
    titleHighlight: 'SQL',
    titleSuffix: '',
    fullTitle: 'Introduction to SQL',
    seoTitle: 'Introduction to SQL Course | LearnDepth Academy',
    description:
      'Learn how to create, query, and analyze relational databases using SQL through practical, hands-on exercises.',
    difficulty: 'Beginner Friendly',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '1 Month',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['PostgreSQL', 'MySQL', 'SQL Server', 'SQLite', 'DBeaver', 'pgAdmin'],
    introHeading: 'Get an Introduction to SQL',
    detailedDescription:
      'Much of the world’s structured data—from financial ledgers to healthcare records and e-commerce transactions—lives inside relational databases. Being able to query, filter, and summarize data from these tables is an essential skill for developers, data analysts, and AI engineers alike. In this course, you will learn how relational databases work, write clean SQL queries from scratch, combine data across multiple tables with joins, and turn raw records into actionable answers.',
    learningOutcomes: [
      { verb: 'Define', text: 'relational databases and explain how structured data is stored.' },
      { verb: 'Identify', text: 'tables, fields, records and data types.' },
      { verb: 'Write', text: 'SQL queries to retrieve information from relational tables.' },
      { verb: 'Apply', text: 'SELECT, FROM, WHERE, DISTINCT and other essential clauses.' },
      { verb: 'Use', text: 'filtering, sorting and aggregation.' },
      { verb: 'Understand', text: 'joins and combine information across multiple tables.' }
    ],
    prerequisites: null,
    tools: [
      { name: 'PostgreSQL', deviconClass: 'devicon-postgresql-plain colored' },
      { name: 'MySQL', deviconClass: 'devicon-mysql-plain colored' },
      { name: 'SQL Server', deviconClass: 'devicon-microsoftsqlserver-plain colored' },
      { name: 'SQLite', deviconClass: 'devicon-sqlite-plain colored' },
      { name: 'DBeaver', deviconClass: 'devicon-dbeaver-plain colored' },
      { name: 'pgAdmin', customIconKey: 'pgadmin' }
    ],
    modules: [
      {
        number: 1,
        title: 'Introduction to SQL',
        lessons: [
          {
            title: 'Meet Databases & SQL',
            description:
              'Understand what relational databases are, how they are structured with tables, fields, and records, and what SQL is used for.'
          },
          {
            title: 'Write Your First SQL',
            description:
              'Write your first SQL queries using SELECT, FROM, LIMIT, and ORDER BY to retrieve and sort records from database tables.'
          },
          {
            title: 'Complete Your SQL Foundation',
            description:
              'Filter records with WHERE, handle unique values with DISTINCT, rename columns with AS, and aggregate data using GROUP BY.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Data Science Program', href: '/courses/data-science', certified: true },
      { title: 'Python Full Stack Developer', href: '/courses/python-full-stack-development', certified: true },
      { title: 'Data Science Internship', href: '/#internship-form', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: 'Course Glossary', subtitle: 'Included inside course modules', href: null },
      { title: 'Practice Datasets', subtitle: 'Included inside course modules', href: null },
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' }
    ],
    topics: ['Data Manipulation'],
    proPlus: {
      title: 'SQL Pro+',
      subtitle: 'Live SQL workshops · 1:1 database career mentorship · Real-world database projects',
      thumbnailIconClass: 'devicon-postgresql-plain',
      benefits: [
        'Live SQL workshops',
        '1:1 database career mentorship',
        'Placement preparation',
        'Real-world database projects'
      ]
    },
    certificate: {
      courseName: 'Introduction to SQL',
      statement:
        'has successfully completed Introduction to SQL, demonstrating proficiency in relational database querying, filtering, aggregation, and joins.'
    },
    enrollment: {
      programId: 'data-science',
      programName: 'Introduction to SQL'
    }
  },
  'full-stack-development': {
    slug: 'full-stack-development',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'Development',
    titlePrefix: 'Full Stack ',
    titleHighlight: 'Web',
    titleSuffix: ' Development',
    fullTitle: 'Full Stack Development',
    seoTitle: 'Full Stack Development Course | LearnDepth Academy',
    description:
      'Become a Full Stack Developer. Master React, Node.js, Express, MongoDB, and modern web architecture with hands-on projects.',
    difficulty: 'Beginner to Intermediate',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '6 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['HTML/CSS', 'JavaScript', 'React', 'Node.js', 'MongoDB', 'Express'],
    introHeading: 'Master Modern JavaScript Full Stack Engineering',
    detailedDescription:
      'Full Stack Web Development equips you with both frontend and backend engineering skills to build complete web applications. You will learn semantic HTML, modern CSS, JavaScript fundamentals, React component architecture, Node.js and Express APIs, and MongoDB data modeling through guided, real-world projects.',
    learningOutcomes: [
      { verb: 'Build', text: 'responsive layouts using semantic HTML5, Flexbox, and CSS Grid.' },
      { verb: 'Develop', text: 'interactive single-page applications with React and modern hooks.' },
      { verb: 'Create', text: 'RESTful APIs and middleware using Node.js and Express.' },
      { verb: 'Model', text: 'and query NoSQL document databases with MongoDB.' },
      { verb: 'Implement', text: 'secure authentication, validation, and error handling.' }
    ],
    prerequisites: null,
    tools: [
      { name: 'React', deviconClass: 'devicon-react-original colored' },
      { name: 'Node.js', deviconClass: 'devicon-nodejs-plain colored' },
      { name: 'Express', deviconClass: 'devicon-express-original' },
      { name: 'MongoDB', deviconClass: 'devicon-mongodb-plain colored' },
      { name: 'JavaScript', deviconClass: 'devicon-javascript-plain colored' },
      { name: 'Git', deviconClass: 'devicon-git-plain colored' }
    ],
    modules: [
      {
        number: 1,
        title: 'Frontend Foundations & Modern React',
        lessons: [
          {
            title: 'HTML5, CSS3 & Responsive Layouts',
            description: 'Build accessible, mobile-first web layouts using Flexbox and CSS Grid.'
          },
          {
            title: 'JavaScript ES6+ & React Components',
            description: 'Develop interactive UI components with React hooks, props, and client-side routing.'
          }
        ]
      },
      {
        number: 2,
        title: 'Backend Engineering with Node.js, Express & MongoDB',
        lessons: [
          {
            title: 'REST APIs with Node.js & Express',
            description: 'Structure controllers, middleware, and validation for production APIs.'
          },
          {
            title: 'MongoDB Schemas & Full Stack Integration',
            description: 'Persist application data in MongoDB and connect frontend views to backend services.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Python Full Stack Developer', href: '/courses/python-full-stack-development', certified: true },
      { title: 'Web Development Internship', href: '/#internship-form', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' },
      { title: 'Full Stack Project Guides', subtitle: 'Included inside course modules', href: null }
    ],
    topics: ['Full Stack Development', 'Web Engineering'],
    proPlus: {
      title: 'Full Stack Pro+',
      subtitle: 'Live full-stack sessions · 1:1 developer mentorship · Production portfolio projects',
      thumbnailIconClass: 'devicon-react-original',
      benefits: [
        'Live Interactive Classes',
        '1:1 developer mentorship',
        'Placement & interview preparation',
        'Full-stack portfolio projects'
      ]
    },
    certificate: {
      courseName: 'Full Stack Development',
      statement:
        'has successfully completed the Full Stack Development program, building modern frontend and backend web applications.'
    },
    enrollment: {
      programId: 'full-stack-development',
      programName: 'Full Stack Development Program'
    }
  },
  'python': {
    slug: 'python',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'Programming',
    titlePrefix: 'Introduction to ',
    titleHighlight: 'Python',
    titleSuffix: ' Programming',
    fullTitle: 'Python Programming',
    seoTitle: 'Python Programming Course | LearnDepth Academy',
    description:
      'Learn Python programming from basics to advanced concepts. Build automation scripts, web apps, and data analysis pipelines.',
    difficulty: 'Beginner Friendly',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '2 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['Python', 'Django', 'Flask', 'Automation'],
    introHeading: 'Start Programming with Python from Scratch',
    detailedDescription:
      'Python is one of the most versatile and beginner-friendly programming languages used across web development, automation, data science, and AI. In this course, you will master variables, control flow, functions, data structures, file handling, and object-oriented programming while building practical scripts and mini-projects.',
    learningOutcomes: [
      { verb: 'Understand', text: 'Python syntax, variables, data types, and control flow.' },
      { verb: 'Work', text: 'with lists, dictionaries, sets, tuples, and comprehensions.' },
      { verb: 'Write', text: 'reusable functions, modules, and object-oriented classes.' },
      { verb: 'Automate', text: 'repetitive file-handling and data-processing tasks.' },
      { verb: 'Build', text: 'foundational backend scripts and web endpoints.' }
    ],
    prerequisites: null,
    tools: [
      { name: 'Python', deviconClass: 'devicon-python-plain colored' },
      { name: 'Jupyter', deviconClass: 'devicon-jupyter-plain colored' },
      { name: 'Django', deviconClass: 'devicon-django-plain colored' },
      { name: 'Flask', deviconClass: 'devicon-flask-original' },
      { name: 'PostgreSQL', deviconClass: 'devicon-postgresql-plain colored' },
      { name: 'Git', deviconClass: 'devicon-git-plain colored' }
    ],
    modules: [
      {
        number: 1,
        title: 'Python Basics & Problem Solving',
        lessons: [
          {
            title: 'Variables, Loops & Control Flow',
            description: 'Write your first Python programs and understand conditional logic and iteration.'
          },
          {
            title: 'Functions & Built-in Data Structures',
            description: 'Organize data cleanly using lists, dictionaries, tuples, sets, and modular functions.'
          },
          {
            title: 'Automation & Mini Projects',
            description: 'Apply Python to file automation, CSV processing, and real-world scripting.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Python Full Stack Developer', href: '/courses/python-full-stack-development', certified: true },
      { title: '30-Day Python Bootcamp', href: '/python-bootcamp', certified: true },
      { title: 'Data Science Program', href: '/courses/data-science', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: '30-Day Python Bootcamp', subtitle: 'Explore intensive Python track', href: '/python-bootcamp' },
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' }
    ],
    topics: ['Python Programming'],
    proPlus: {
      title: 'Python Pro+',
      subtitle: 'Live Python sessions · 1:1 mentor guidance · Practical coding & automation projects',
      thumbnailIconClass: 'devicon-python-plain',
      benefits: [
        'Live Interactive Classes',
        '1:1 Expert Mentorship',
        'Placement Support',
        'Industry Projects & Career Preparation'
      ]
    },
    certificate: {
      courseName: 'Python Programming',
      statement:
        'has successfully completed the Python Programming course, covering core syntax, data structures, and automation.'
    },
    enrollment: {
      programId: 'python',
      programName: 'Python Programming'
    }
  },
  'data-science': {
    slug: 'data-science',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'Data Science',
    titlePrefix: 'Applied ',
    titleHighlight: 'Data Science',
    titleSuffix: ' Program',
    fullTitle: 'Data Science Program',
    seoTitle: 'Data Science Course | LearnDepth Academy',
    description:
      'Learn Data Science from scratch with industry experts. Master Python, Pandas, NumPy, Machine Learning algorithms, and build real-world projects.',
    difficulty: 'Beginner to Intermediate',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '6 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['Python', 'Pandas', 'NumPy', 'Scikit-Learn', 'SQL', 'Tableau'],
    introHeading: 'Turn Raw Data into Actionable Business Insights',
    detailedDescription:
      'Data Science combines programming, statistics, and domain storytelling to extract meaningful insights from complex datasets. You will clean and manipulate real-world data with Pandas and NumPy, perform exploratory data analysis, build interactive dashboards in Power BI, and train predictive models using Scikit-learn.',
    learningOutcomes: [
      { verb: 'Clean', text: 'and transform messy real-world datasets using Pandas and NumPy.' },
      { verb: 'Perform', text: 'exploratory data analysis and statistical hypothesis testing.' },
      { verb: 'Visualize', text: 'trends and KPIs with Python libraries and Power BI dashboards.' },
      { verb: 'Train', text: 'and evaluate regression and classification models in Scikit-learn.' },
      { verb: 'Communicate', text: 'data-driven findings through structured portfolio projects.' }
    ],
    prerequisites: null,
    tools: [
      { name: 'Python', deviconClass: 'devicon-python-plain colored' },
      { name: 'Jupyter Notebook', deviconClass: 'devicon-jupyter-plain colored' },
      { name: 'Pandas', deviconClass: 'devicon-pandas-plain colored' },
      { name: 'NumPy', deviconClass: 'devicon-numpy-plain colored' },
      { name: 'Power BI', customIconKey: 'powerbi' },
      { name: 'Scikit-learn', deviconClass: 'devicon-scikitlearn-plain colored' }
    ],
    modules: [
      {
        number: 1,
        title: 'Data Analysis with Python, Pandas & NumPy',
        lessons: [
          {
            title: 'Data Wrangling & Cleaning',
            description: 'Load, inspect, clean, and aggregate tabular datasets using Pandas and NumPy.'
          },
          {
            title: 'Exploratory Data Analysis & Visualization',
            description: 'Uncover trends, distributions, and correlations with visual storytelling and Power BI.'
          }
        ]
      },
      {
        number: 2,
        title: 'Statistics & Predictive Modeling',
        lessons: [
          {
            title: 'Applied Statistics for Data Science',
            description: 'Apply probability, sampling, and hypothesis testing to real business questions.'
          },
          {
            title: 'Machine Learning with Scikit-learn',
            description: 'Train, tune, and validate supervised models on real-world datasets.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Machine Learning Program', href: '/courses/machine-learning', certified: true },
      { title: 'Introduction to SQL', href: '/courses/introduction-to-sql', certified: true },
      { title: 'Data Science Internship', href: '/#internship-form', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: 'Data Science Overview', subtitle: 'Explore full Data Science curriculum', href: '/data-science' },
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' }
    ],
    topics: ['Data Science', 'Data Manipulation'],
    proPlus: {
      title: 'Data Science Pro+',
      subtitle: 'Live data science workshops · 1:1 career mentorship · Industry analytics projects',
      thumbnailIconClass: 'devicon-pandas-plain',
      benefits: [
        'Live data science workshops',
        '1:1 career mentorship',
        'Placement preparation',
        'Industry-oriented analytics projects'
      ]
    },
    certificate: {
      courseName: 'Data Science Program',
      statement:
        'has successfully completed the Data Science Program, demonstrating proficiency in data analysis, visualization, and machine learning.'
    },
    enrollment: {
      programId: 'data-science',
      programName: 'Data Science Program'
    }
  },
  'machine-learning': {
    slug: 'machine-learning',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'AI & ML',
    titlePrefix: 'Job-Ready ',
    titleHighlight: 'Machine Learning',
    titleSuffix: ' Program',
    fullTitle: 'Machine Learning Program',
    seoTitle: 'Machine Learning Course | LearnDepth Academy',
    description:
      'Dive deep into Machine Learning and predictive modeling. Learn supervised and unsupervised learning, neural networks, and model deployment.',
    difficulty: 'Intermediate',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '6 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['Python', 'Scikit-Learn', 'TensorFlow', 'Keras', 'Mathematics'],
    introHeading: 'Engineer and Deploy Predictive Machine Learning Systems',
    detailedDescription:
      'Move beyond theory into applied Machine Learning. You will master feature engineering, supervised and unsupervised algorithms, neural networks, and model evaluation using Scikit-learn, TensorFlow, PyTorch, and Hugging Face—culminating in end-to-end ML pipelines ready for production.',
    learningOutcomes: [
      { verb: 'Prepare', text: 'datasets with feature scaling, encoding, and validation splits.' },
      { verb: 'Train', text: 'supervised and unsupervised models using Scikit-learn.' },
      { verb: 'Build', text: 'deep learning architectures with TensorFlow and PyTorch.' },
      { verb: 'Evaluate', text: 'model performance using precision, recall, F1, and ROC-AUC.' },
      { verb: 'Fine-tune', text: 'pretrained models from Hugging Face for real-world tasks.' }
    ],
    prerequisites: 'Basic Python programming knowledge is recommended.',
    tools: [
      { name: 'Python', deviconClass: 'devicon-python-plain colored' },
      { name: 'TensorFlow', deviconClass: 'devicon-tensorflow-original colored' },
      { name: 'PyTorch', deviconClass: 'devicon-pytorch-original colored' },
      { name: 'Scikit-learn', deviconClass: 'devicon-scikitlearn-plain colored' },
      { name: 'Jupyter', deviconClass: 'devicon-jupyter-plain colored' },
      { name: 'Hugging Face', customIconKey: 'huggingface' }
    ],
    modules: [
      {
        number: 1,
        title: 'Supervised & Unsupervised Machine Learning',
        lessons: [
          {
            title: 'Feature Engineering & Model Pipelines',
            description: 'Build reproducible preprocessing pipelines and avoid data leakage.'
          },
          {
            title: 'Regression, Classification & Clustering',
            description: 'Implement linear models, tree ensembles, and clustering algorithms in Scikit-learn.'
          }
        ]
      },
      {
        number: 2,
        title: 'Deep Learning & Model Deployment',
        lessons: [
          {
            title: 'Neural Networks with TensorFlow & PyTorch',
            description: 'Train multi-layer neural networks and optimize generalization.'
          },
          {
            title: 'Evaluation & Production Packaging',
            description: 'Benchmark models and expose predictions through clean Python APIs.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Generative AI & LLMs Program', href: '/courses/generative-ai', certified: true },
      { title: 'Data Science Program', href: '/courses/data-science', certified: true },
      { title: 'Machine Learning Internship', href: '/#internship-form', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' },
      { title: 'ML Benchmark Notebooks', subtitle: 'Included inside course modules', href: null }
    ],
    topics: ['Machine Learning', 'Deep Learning'],
    proPlus: {
      title: 'Machine Learning Pro+',
      subtitle: 'Live ML sessions · 1:1 technical mentorship · Applied ML projects & interview prep',
      thumbnailIconClass: 'devicon-tensorflow-original',
      benefits: [
        'Live ML sessions',
        '1:1 technical mentorship',
        'Interview preparation',
        'Applied ML projects'
      ]
    },
    certificate: {
      courseName: 'Machine Learning Program',
      statement:
        'has successfully completed the Machine Learning Program, building and deploying predictive models on real-world datasets.'
    },
    enrollment: {
      programId: 'machine-learning',
      programName: 'Machine Learning Program'
    }
  },
  'generative-ai': {
    slug: 'generative-ai',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'Artificial Intelligence',
    titlePrefix: 'Generative AI & ',
    titleHighlight: 'LLMs',
    titleSuffix: ' Program',
    fullTitle: 'Generative AI & LLMs Program',
    seoTitle: 'Generative AI & LLMs Course | LearnDepth Academy',
    description:
      'Master Generative AI, Large Language Models (LLMs), LangChain, and prompt engineering to build the next generation of AI applications.',
    difficulty: 'Intermediate',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '4 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['Python', 'LangChain', 'OpenAI', 'HuggingFace', 'Vector DBs'],
    introHeading: 'Build Production LLM & Agentic AI Applications',
    detailedDescription:
      'Generative AI is transforming how software is built. In this practical program, you will learn how Large Language Models work, design structured prompts, orchestrate multi-step workflows with LangChain, connect custom knowledge bases using Vector Databases, and ship interactive AI apps with Streamlit.',
    learningOutcomes: [
      { verb: 'Design', text: 'reliable prompts and structured outputs for Large Language Models.' },
      { verb: 'Orchestrate', text: 'LLM chains, memory, and tool-calling agents using LangChain.' },
      { verb: 'Implement', text: 'Retrieval-Augmented Generation (RAG) pipelines with Vector Databases.' },
      { verb: 'Integrate', text: 'OpenAI and Hugging Face models into Python backends.' },
      { verb: 'Deploy', text: 'interactive AI prototypes and assistants with Streamlit.' }
    ],
    prerequisites: 'Basic Python programming and foundational ML awareness.',
    tools: [
      { name: 'Python', deviconClass: 'devicon-python-plain colored' },
      { name: 'LangChain', customIconKey: 'langchain' },
      { name: 'OpenAI', customIconKey: 'openai' },
      { name: 'Hugging Face', customIconKey: 'huggingface' },
      { name: 'Vector Databases', customIconKey: 'vectordb' },
      { name: 'Streamlit', deviconClass: 'devicon-streamlit-plain colored' }
    ],
    modules: [
      {
        number: 1,
        title: 'Foundations of LLMs & Prompt Engineering',
        lessons: [
          {
            title: 'How Large Language Models Work',
            description: 'Understand tokenization, context windows, temperature, and structured JSON outputs.'
          },
          {
            title: 'Prompt Patterns & Evaluation',
            description: 'Design reliable few-shot and chain-of-thought prompts for real applications.'
          }
        ]
      },
      {
        number: 2,
        title: 'RAG Pipelines, LangChain & Agentic Workflows',
        lessons: [
          {
            title: 'Embeddings & Vector Databases',
            description: 'Index documents and build semantic retrieval pipelines for accurate grounded answers.'
          },
          {
            title: 'Tool-Calling Agents & Streamlit Apps',
            description: 'Orchestrate multi-step agents with LangChain and ship interactive interfaces.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Machine Learning Program', href: '/courses/machine-learning', certified: true },
      { title: 'Python Full Stack Developer', href: '/courses/python-full-stack-development', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' },
      { title: 'Prompt & RAG Templates', subtitle: 'Included inside course modules', href: null }
    ],
    topics: ['Generative AI', 'Agentic AI'],
    proPlus: {
      title: 'Generative AI Pro+',
      subtitle: 'Live GenAI & LLM sessions · 1:1 technical mentorship · Production AI projects',
      thumbnailIconClass: 'devicon-python-plain',
      benefits: [
        'Live Interactive Classes',
        '1:1 technical mentorship',
        'Placement & interview preparation',
        'Industry Projects & Career Preparation'
      ]
    },
    certificate: {
      courseName: 'Generative AI & LLMs Program',
      statement:
        'has successfully completed the Generative AI & LLMs Program, applying modern LLM workflows and AI agents.'
    },
    enrollment: {
      programId: 'generative-ai',
      programName: 'Generative AI & LLMs Program'
    }
  },
  'introduction-to-artificial-intelligence': {
    slug: 'introduction-to-artificial-intelligence',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'AI',
    titlePrefix: 'Introduction to ',
    titleHighlight: 'Artificial Intelligence',
    titleSuffix: '',
    fullTitle: 'Introduction to Artificial Intelligence',
    seoTitle: 'Introduction to Artificial Intelligence | LearnDepth Academy',
    description:
      'Explore the fundamentals of Artificial Intelligence, understand how intelligent systems work and discover practical AI applications.',
    difficulty: 'Beginner Friendly',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '4 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['Python', 'OpenAI', 'Hugging Face', 'LangChain', 'TensorFlow', 'Jupyter'],
    introHeading: 'Understand How Intelligent AI Systems Work',
    detailedDescription:
      'Artificial Intelligence is reshaping every modern industry—from software engineering and healthcare to finance and operations. In Introduction to Artificial Intelligence, you will build a clear conceptual and practical foundation in how intelligent systems perceive, reason, and generate outputs. You will explore machine learning basics, neural networks, Large Language Models, prompt engineering, and real-world AI workflows.',
    learningOutcomes: [
      { verb: 'Understand', text: 'core AI concepts, machine learning paradigms, and neural networks.' },
      { verb: 'Explore', text: 'how Large Language Models and Generative AI systems process prompts.' },
      { verb: 'Apply', text: 'structured prompt engineering for coding, analysis, and automation.' },
      { verb: 'Build', text: 'practical AI workflows using Python, OpenAI, and Hugging Face.' },
      { verb: 'Evaluate', text: 'AI limitations, reliability, and responsible implementation practices.' }
    ],
    prerequisites: null,
    tools: [
      { name: 'Python', deviconClass: 'devicon-python-plain colored' },
      { name: 'OpenAI', customIconKey: 'openai' },
      { name: 'Hugging Face', customIconKey: 'huggingface' },
      { name: 'LangChain', customIconKey: 'langchain' },
      { name: 'TensorFlow', deviconClass: 'devicon-tensorflow-original colored' },
      { name: 'Jupyter', deviconClass: 'devicon-jupyter-plain colored' }
    ],
    modules: [
      {
        number: 1,
        title: 'Foundations of Artificial Intelligence',
        lessons: [
          {
            title: 'What Is Artificial Intelligence?',
            description: 'Explore rule-based systems, machine learning, deep learning, and how modern AI models learn patterns from data.'
          },
          {
            title: 'Generative AI & Large Language Models',
            description: 'Understand how LLMs work, tokenization, context windows, and practical prompt engineering.'
          },
          {
            title: 'Real-World AI Applications',
            description: 'See how AI powers search, recommendations, assistants, and workflow automation across industries.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Generative AI & LLMs Program', href: '/courses/generative-ai', certified: true },
      { title: 'Machine Learning Program', href: '/courses/machine-learning', certified: true },
      { title: 'Introduction to AI Automation', href: '/courses/introduction-to-ai-automation', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' },
      { title: 'AI Foundations Guide', subtitle: 'Included inside course modules', href: null }
    ],
    topics: ['Artificial Intelligence', 'Generative AI'],
    proPlus: {
      title: 'Artificial Intelligence Pro+',
      subtitle: 'Live AI workshops · 1:1 technical mentorship · Applied AI & RAG projects',
      thumbnailIconClass: 'devicon-python-plain',
      benefits: [
        'Live Interactive Classes',
        '1:1 Expert Mentorship',
        'Placement Support',
        'Industry Projects & Career Preparation'
      ]
    },
    certificate: {
      courseName: 'Introduction to Artificial Intelligence',
      statement:
        'has successfully completed Introduction to Artificial Intelligence, demonstrating foundational knowledge of AI systems, LLMs, and practical AI applications.'
    },
    enrollment: {
      programId: 'generative-ai',
      programName: 'Introduction to Artificial Intelligence'
    }
  },
  'introduction-to-python-programming': {
    slug: 'introduction-to-python-programming',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'Development',
    titlePrefix: 'Introduction to ',
    titleHighlight: 'Python',
    titleSuffix: ' Programming',
    fullTitle: 'Introduction to Python Programming',
    seoTitle: 'Introduction to Python Programming | LearnDepth Academy',
    description:
      'Learn Python fundamentals, write your first programs and build a strong foundation in programming.',
    difficulty: 'Beginner Friendly',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '2 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['Python', 'VS Code', 'Jupyter Notebook', 'PyCharm', 'NumPy', 'Pandas'],
    introHeading: 'Start Writing Clean Python Code from Day One',
    detailedDescription:
      'Python is the #1 starting language for software engineering, data science, and AI development. In Introduction to Python Programming, you will learn syntax, variables, conditionals, loops, functions, data structures, and object-oriented programming through hands-on coding exercises and practical mini-projects.',
    learningOutcomes: [
      { verb: 'Write', text: 'clean Python programs using variables, operators, and control flow.' },
      { verb: 'Master', text: 'lists, tuples, dictionaries, sets, and string manipulation.' },
      { verb: 'Build', text: 'modular programs with functions, error handling, and file I/O.' },
      { verb: 'Apply', text: 'object-oriented programming principles using classes and methods.' },
      { verb: 'Explore', text: 'NumPy and Pandas for foundational data handling.' }
    ],
    prerequisites: null,
    tools: [
      { name: 'Python', deviconClass: 'devicon-python-plain colored' },
      { name: 'VS Code', deviconClass: 'devicon-vscode-plain colored' },
      { name: 'Jupyter Notebook', deviconClass: 'devicon-jupyter-plain colored' },
      { name: 'PyCharm', deviconClass: 'devicon-pycharm-plain colored' },
      { name: 'NumPy', deviconClass: 'devicon-numpy-plain colored' },
      { name: 'Pandas', deviconClass: 'devicon-pandas-plain colored' }
    ],
    modules: [
      {
        number: 1,
        title: 'Python Syntax, Control Flow & Data Structures',
        lessons: [
          {
            title: 'Variables, Data Types & Conditionals',
            description: 'Set up Python and write programs using strings, numbers, booleans, and if/else logic.'
          },
          {
            title: 'Loops, Functions & Collections',
            description: 'Automate repetitive logic with for/while loops and organize data with lists and dictionaries.'
          },
          {
            title: 'Object-Oriented Python & Mini Project',
            description: 'Structure reusable classes and build a complete beginner Python project.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Python Full Stack Developer', href: '/courses/python-full-stack-development', certified: true },
      { title: '30-Day Python Bootcamp', href: '/python-bootcamp', certified: true },
      { title: 'Data Science Program', href: '/courses/data-science', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: '30-Day Python Bootcamp', subtitle: 'Explore intensive Python track', href: '/python-bootcamp' },
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' }
    ],
    topics: ['Python Programming', 'Software Foundations'],
    proPlus: {
      title: 'Python Programming Pro+',
      subtitle: 'Live Python sessions · 1:1 mentor guidance · Portfolio building & interview prep',
      thumbnailIconClass: 'devicon-python-plain',
      benefits: [
        'Live Interactive Classes',
        '1:1 Expert Mentorship',
        'Placement Support',
        'Industry Projects & Career Preparation'
      ]
    },
    certificate: {
      courseName: 'Introduction to Python Programming',
      statement:
        'has successfully completed Introduction to Python Programming, demonstrating proficiency in core Python syntax, data structures, and problem solving.'
    },
    enrollment: {
      programId: 'python',
      programName: 'Introduction to Python Programming'
    }
  },
  'introduction-to-full-stack-development': {
    slug: 'introduction-to-full-stack-development',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'Development',
    titlePrefix: 'Introduction to ',
    titleHighlight: 'Full Stack',
    titleSuffix: ' Development',
    fullTitle: 'Introduction to Full Stack Development',
    seoTitle: 'Introduction to Full Stack Development | LearnDepth Academy',
    description:
      'Discover frontend and backend development, understand how modern web applications work and build your development foundation.',
    difficulty: 'Beginner Friendly',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '6 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Node.js', 'MongoDB'],
    introHeading: 'Understand End-to-End Web Application Architecture',
    detailedDescription:
      'Introduction to Full Stack Development walks you through how modern web applications are designed, built, and connected from browser to database. You will learn responsive frontend fundamentals with HTML, CSS, JavaScript, and React, alongside backend APIs using Node.js and databases with MongoDB.',
    learningOutcomes: [
      { verb: 'Build', text: 'responsive web pages with semantic HTML5 and modern CSS3.' },
      { verb: 'Program', text: 'interactive browser behavior using modern JavaScript (ES6+).' },
      { verb: 'Create', text: 'reusable UI components with React.' },
      { verb: 'Understand', text: 'how REST APIs, servers, and databases communicate.' },
      { verb: 'Connect', text: 'frontend interfaces to backend endpoints and persistent storage.' }
    ],
    prerequisites: null,
    tools: [
      { name: 'HTML5', deviconClass: 'devicon-html5-plain colored' },
      { name: 'CSS3', deviconClass: 'devicon-css3-plain colored' },
      { name: 'JavaScript', deviconClass: 'devicon-javascript-plain colored' },
      { name: 'React', deviconClass: 'devicon-react-original colored' },
      { name: 'Node.js', deviconClass: 'devicon-nodejs-plain colored' },
      { name: 'MongoDB', deviconClass: 'devicon-mongodb-plain colored' }
    ],
    modules: [
      {
        number: 1,
        title: 'How Modern Web Applications Work',
        lessons: [
          {
            title: 'Frontend Foundations: HTML, CSS & JS',
            description: 'Structure web pages, style responsive layouts, and add DOM interactivity.'
          },
          {
            title: 'Component UIs with React',
            description: 'Organize interfaces into reusable React components with props and state.'
          },
          {
            title: 'Backend APIs & Databases',
            description: 'Understand HTTP requests, Node.js routes, and storing records in MongoDB.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Python Full Stack Developer', href: '/courses/python-full-stack-development', certified: true },
      { title: 'Web Development Internship', href: '/#internship-form', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' },
      { title: 'Full Stack Starter Templates', subtitle: 'Included inside course modules', href: null }
    ],
    topics: ['Full Stack Development', 'Web Engineering'],
    proPlus: {
      title: 'Full Stack Development Pro+',
      subtitle: 'Live development sessions · 1:1 developer mentorship · Full-stack portfolio projects',
      thumbnailIconClass: 'devicon-react-original',
      benefits: [
        'Live development sessions',
        '1:1 developer mentorship',
        'Placement & interview preparation',
        'Full-stack portfolio projects'
      ]
    },
    certificate: {
      courseName: 'Introduction to Full Stack Development',
      statement:
        'has successfully completed Introduction to Full Stack Development, demonstrating foundational proficiency in frontend and backend web development.'
    },
    enrollment: {
      programId: 'full-stack-development',
      programName: 'Introduction to Full Stack Development'
    }
  },
  'introduction-to-java-programming': {
    slug: 'introduction-to-java-programming',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'Development',
    titlePrefix: 'Introduction to ',
    titleHighlight: 'Java',
    titleSuffix: ' Programming',
    fullTitle: 'Introduction to Java Programming',
    seoTitle: 'Introduction to Java Programming | LearnDepth Academy',
    description:
      'Understand Java fundamentals, object-oriented programming and the concepts behind building software applications.',
    difficulty: 'Beginner Friendly',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '3-6 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['Java', 'Spring Boot', 'IntelliJ IDEA', 'Maven', 'PostgreSQL', 'Git'],
    introHeading: 'Master Java & Object-Oriented Software Design',
    detailedDescription:
      'Java powers enterprise backends, Android apps, and large-scale distributed systems. In Introduction to Java Programming, you will learn Java syntax, strong typing, object-oriented programming (encapsulation, inheritance, polymorphism), collections, exception handling, and how backend services are structured.',
    learningOutcomes: [
      { verb: 'Write', text: 'type-safe Java programs using variables, loops, and methods.' },
      { verb: 'Apply', text: 'object-oriented principles: classes, inheritance, interfaces, and polymorphism.' },
      { verb: 'Work', text: 'with Java Collections Framework (List, Set, Map) and generics.' },
      { verb: 'Handle', text: 'runtime errors cleanly with Java exception handling.' },
      { verb: 'Build', text: 'structured console and backend-ready Java applications.' }
    ],
    prerequisites: null,
    tools: [
      { name: 'Java', deviconClass: 'devicon-java-plain colored' },
      { name: 'Spring Boot', deviconClass: 'devicon-spring-original colored' },
      { name: 'IntelliJ IDEA', deviconClass: 'devicon-intellij-plain colored' },
      { name: 'Maven', deviconClass: 'devicon-maven-plain colored' },
      { name: 'PostgreSQL', deviconClass: 'devicon-postgresql-plain colored' },
      { name: 'Git', deviconClass: 'devicon-git-plain colored' }
    ],
    modules: [
      {
        number: 1,
        title: 'Java Fundamentals & Object-Oriented Programming',
        lessons: [
          {
            title: 'Java Syntax, JVM & Control Flow',
            description: 'Understand how Java compiles and runs, and write your first typed Java programs.'
          },
          {
            title: 'Classes, Objects & Inheritance',
            description: 'Model real-world entities using encapsulation, constructors, interfaces, and inheritance.'
          },
          {
            title: 'Collections & Exception Handling',
            description: 'Manage dynamic data with ArrayList and HashMap while handling exceptions safely.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Java Development Internship', href: '/#internship-form', certified: true },
      { title: 'Data Structures & Algorithms', href: '/programs/dsa', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: 'Java Internship Track', subtitle: 'Explore Java internship opportunities', href: '/#internship-form' },
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' }
    ],
    topics: ['Java Programming', 'Object-Oriented Design'],
    proPlus: {
      title: 'Java Developer Pro+',
      subtitle: 'Live Java & Spring sessions · 1:1 mentor guidance · Backend portfolio & interview prep',
      thumbnailIconClass: 'devicon-java-plain',
      benefits: [
        'Live Interactive Classes',
        '1:1 Expert Mentorship',
        'Placement Support',
        'Industry Projects & Career Preparation'
      ]
    },
    certificate: {
      courseName: 'Introduction to Java Programming',
      statement:
        'has successfully completed Introduction to Java Programming, demonstrating proficiency in Java syntax, object-oriented design, and core software development.'
    },
    enrollment: {
      programId: 'dsa',
      programName: 'Introduction to Java Programming'
    }
  },
  'introduction-to-ai-automation': {
    slug: 'introduction-to-ai-automation',
    categoryBadge: 'COURSE',
    breadcrumbCategory: 'Automation',
    titlePrefix: 'Introduction to ',
    titleHighlight: 'AI Automation',
    titleSuffix: '',
    fullTitle: 'Introduction to AI Automation',
    seoTitle: 'Introduction to AI Automation | LearnDepth Academy',
    description:
      'Discover how AI-powered automation works and learn to create intelligent workflows that simplify repetitive tasks.',
    difficulty: 'Beginner Friendly',
    rating: null,
    reviewCount: null,
    lastUpdated: null,
    duration: '1-2 Months',
    mode: 'Self-Paced Learning',
    highlights: [
      'Self-Paced Learning',
      'Hands-on Exercises',
      'Practical Projects',
      'Course Completion Certificate'
    ],
    technologies: ['Python', 'OpenAI', 'LangChain', 'FastAPI', 'PostgreSQL', 'Docker'],
    introHeading: 'Automate Real Workflows with AI & Intelligent Agents',
    detailedDescription:
      'AI Automation combines workflow orchestration, APIs, and Large Language Models to eliminate repetitive manual work. In Introduction to AI Automation, you will learn how triggers, webhooks, APIs, and LLM reasoning steps connect together to automate lead routing, document summarization, email triage, and operational workflows.',
    learningOutcomes: [
      { verb: 'Understand', text: 'how triggers, webhooks, APIs, and AI nodes form automated workflows.' },
      { verb: 'Design', text: 'structured prompts that return reliable JSON for downstream automation.' },
      { verb: 'Connect', text: 'external apps, spreadsheets, and databases into end-to-end pipelines.' },
      { verb: 'Build', text: 'practical AI assistants for summarization, routing, and support.' },
      { verb: 'Test', text: 'and monitor automated workflows with safe fallbacks and error handling.' }
    ],
    prerequisites: null,
    tools: [
      { name: 'Python', deviconClass: 'devicon-python-plain colored' },
      { name: 'OpenAI', customIconKey: 'openai' },
      { name: 'LangChain', customIconKey: 'langchain' },
      { name: 'FastAPI', deviconClass: 'devicon-fastapi-plain colored' },
      { name: 'PostgreSQL', deviconClass: 'devicon-postgresql-plain colored' },
      { name: 'Docker', deviconClass: 'devicon-docker-plain colored' }
    ],
    modules: [
      {
        number: 1,
        title: 'AI Workflow Automation Fundamentals',
        lessons: [
          {
            title: 'Triggers, Webhooks & APIs',
            description: 'Learn how modern apps communicate via webhooks and REST APIs to trigger automated actions.'
          },
          {
            title: 'Adding LLM Intelligence to Workflows',
            description: 'Use OpenAI and LangChain to classify, summarize, and route unstructured text automatically.'
          },
          {
            title: 'Building End-to-End Business Automations',
            description: 'Combine data storage, notifications, and AI steps into a reliable practical workflow.'
          }
        ]
      }
    ],
    tracks: [
      { title: 'Generative AI & LLMs Program', href: '/courses/generative-ai', certified: true },
      { title: 'Introduction to Artificial Intelligence', href: '/courses/introduction-to-artificial-intelligence', certified: true }
    ],
    instructors: [VERIFIED_INSTRUCTORS.gagan],
    collaborators: [],
    resources: [
      { title: 'Certificate Verification', subtitle: 'Verify issued LearnDepth credentials', href: '/verify-certificate' },
      { title: 'Workflow Automation Templates', subtitle: 'Included inside course modules', href: null }
    ],
    topics: ['AI Automation', 'Agentic Workflows'],
    proPlus: {
      title: 'AI Automation Pro+',
      subtitle: 'Live automation workshops · 1:1 mentor guidance · Production AI workflow projects',
      thumbnailIconClass: 'devicon-python-plain',
      benefits: [
        'Live Interactive Classes',
        '1:1 Expert Mentorship',
        'Placement Support',
        'Industry Projects & Career Preparation'
      ]
    },
    certificate: {
      courseName: 'Introduction to AI Automation',
      statement:
        'has successfully completed Introduction to AI Automation, demonstrating practical skills in designing API-driven and AI-powered workflows.'
    },
    enrollment: {
      programId: 'generative-ai',
      programName: 'Introduction to AI Automation'
    }
  }
};

export function getCourseLandingBySlug(slug) {
  return courseLandingData[slug] || null;
}

export function getRelatedCourses(currentSlug, limit = 4) {
  const current = courseLandingData[currentSlug];
  if (!current) return [];

  const aliasMap = {
    'introduction-to-python-programming': 'python',
    'python': 'introduction-to-python-programming',
    'introduction-to-full-stack-development': 'full-stack-development',
    'full-stack-development': 'introduction-to-full-stack-development'
  };
  const excludedSlug = aliasMap[currentSlug];

  const allCourses = Object.values(courseLandingData).filter(
    (c) => c.slug !== currentSlug && c.slug !== excludedSlug
  );

  const selected = [];
  const usedSlugs = new Set([currentSlug, ...(excludedSlug ? [excludedSlug] : [])]);

  if (Array.isArray(current.relatedSlugs)) {
    for (const slug of current.relatedSlugs) {
      if (!usedSlugs.has(slug) && courseLandingData[slug]) {
        selected.push(courseLandingData[slug]);
        usedSlugs.add(slug);
      }
      if (selected.length >= limit) return selected;
    }
  }

  const currentTopics = new Set((current.topics || []).map((t) => t.toLowerCase()));
  const currentTechs = new Set((current.technologies || []).map((t) => t.toLowerCase()));

  const scored = allCourses
    .filter((c) => !usedSlugs.has(c.slug))
    .map((candidate) => {
      let score = 0;
      if (candidate.breadcrumbCategory === current.breadcrumbCategory) score += 3;
      for (const topic of candidate.topics || []) {
        if (currentTopics.has(topic.toLowerCase())) score += 2;
      }
      for (const tech of candidate.technologies || []) {
        if (currentTechs.has(tech.toLowerCase())) score += 1;
      }
      return { candidate, score };
    })
    .sort((a, b) => b.score - a.score);

  for (const { candidate } of scored) {
    if (selected.length >= limit) break;
    selected.push(candidate);
    usedSlugs.add(candidate.slug);
  }

  return selected;
}

export const courseLandingList = Object.values(courseLandingData);
