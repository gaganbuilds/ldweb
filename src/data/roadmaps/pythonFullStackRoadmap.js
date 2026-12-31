import pythonFullStackImg from '../../assets/roadmap-python-full-stack.jpg';

const makeTopic = (id, title, status, estimatedTime, subtopics, detail, optional = false) => ({
  id,
  title,
  status,
  estimatedTime,
  optional,
  subtopics,
  detail
});

export const pythonFullStackRoadmap = {
  slug: 'python-full-stack',
  categoryLabel: 'Career Learning Path',
  breadcrumbLabel: 'Python Full Stack',
  title: 'Python Full Stack Developer Roadmap',
  seoTitle: 'Python Full Stack Developer Roadmap | LearnDepth Academy',
  description:
    'Master Python, Git, modern React & TypeScript frontends, PostgreSQL databases, FastAPI & Django REST APIs, testing, and Docker deployment.',
  stagesCount: '7 Stages',
  projectsCount: '4 Industry Projects',
  difficulty: 'Beginner to Intermediate',
  duration: '6–8 Months',
  focusLabel: 'Industry Focused',
  heroImage: pythonFullStackImg,
  heroAlt: '3D isometric Python Full Stack architecture with Python, React, PostgreSQL, and Docker tiles',
  ctaCourseHref: '/courses/python-full-stack-development',
  stages: [
    {
      id: 'pyfs-core',
      number: 1,
      title: 'Python Core, Typing & Tooling',
      shortDesc: 'Data structures, OOP, type annotations, virtual environments, and pytest.',
      status: 'completed',
      estimatedTime: '3–4 Weeks',
      overview: 'Build strong Python engineering habits before touching web frameworks.',
      whyItMatters: 'Clean OOP, typing, and testing habits prevent spaghetti code in large web backends.',
      keyTakeaways: ['Master lists, dicts, sets & comprehensions', 'Design modular classes & dataclasses', 'Write unit tests with pytest'],
      tools: ['Python 3.11+', 'VS Code', 'pytest', 'ruff'],
      prerequisites: 'Basic computer literacy.',
      topics: [
        makeTopic('pyfs-ds-oop', 'Data Structures, OOP & Typing', 'completed', '8–10 Hours', [
          { title: 'Collections & Complexity', summary: 'Choosing dict/set (O(1) lookup) vs list for clean performance.' },
          { title: 'Classes, Dataclasses & Exceptions', summary: 'Modeling domain objects cleanly with custom error types.' },
          { title: 'Type Hints & Linting', summary: 'Using Python type annotations and ruff for bug-free code.' }
        ], {
          whatItIs: 'Core Python language constructs and modern static typing.',
          whyItExists: 'Dynamic languages scale safely only when teams enforce clear data contracts and tests.',
          explanation: 'Learn how Python executes modules, manages memory via references, and structures business logic into testable functions and dataclasses.',
          industryApplication: 'Foundation for Django, FastAPI, data pipelines, and automation.',
          steps: ['Practice dict/set operations.', 'Model entities with @dataclass.', 'Write pytest unit tests.'],
          codeExample: `from dataclasses import dataclass

@dataclass
class CourseItem:
    slug: str
    hours: int`,
          expectedResult: 'Modular Python code passing automated pytest checks.',
          commonErrors: 'Using mutable default arguments like def add(items=[]): instead of None.',
          tools: ['Python 3.11+', 'pytest', 'ruff'],
          prerequisites: 'None.',
          nextTopic: 'Git, HTTP & Web Foundations',
          resources: [
            { label: 'Python Official Docs', url: 'https://docs.python.org/3/' },
            { label: 'pytest Documentation', url: 'https://docs.pytest.org/' },
            { label: 'LearnDepth Python Course', url: '/courses/introduction-to-python-programming' }
          ],
          knowledgeCheck: {
            question: 'Why avoid mutable default arguments like def fn(items=[]): in Python?',
            options: ['The default list is shared across all calls to fn', 'Python forbids lists in functions', 'It slows down CSS'],
            correctIndex: 0,
            explanation: 'Default mutable objects are evaluated once at function definition, causing state leaks across calls.'
          }
        })
      ]
    },
    {
      id: 'pyfs-git-http',
      number: 2,
      title: 'Git, HTTP & Web Foundations',
      shortDesc: 'Git branching, HTTP methods/status codes, REST principles, and JSON.',
      status: 'completed',
      estimatedTime: '1–2 Weeks',
      overview: 'Understand how browsers, servers, DNS, TLS, and REST APIs communicate over HTTP.',
      whyItMatters: 'Full stack debugging requires fluency in HTTP headers, status codes, CORS, and Git workflows.',
      keyTakeaways: ['Git branch, merge & PR workflow', 'HTTP verbs, headers & status codes', 'RESTful resource design'],
      tools: ['Git', 'GitHub', 'curl', 'Browser DevTools'],
      prerequisites: 'Stage 1.',
      topics: [
        makeTopic('pyfs-http-rest', 'HTTP, REST & Git Workflows', 'completed', '5–6 Hours', [
          { title: 'HTTP Methods & Status Codes', summary: 'GET/POST/PUT/PATCH/DELETE and 2xx/4xx/5xx semantics.' },
          { title: 'CORS & Browser Security', summary: 'How preflight OPTIONS requests and Access-Control headers work.' },
          { title: 'Git Feature Branches', summary: 'Branching, resolving merge conflicts, and clean commit history.' }
        ], {
          whatItIs: 'The networking and version-control fundamentals behind every web application.',
          whyItExists: 'Frontend and backend teams coordinate through HTTP contracts and Git pull requests.',
          explanation: 'Learn stateless HTTP request/response lifecycles, idempotency, and how browsers enforce Same-Origin Policy.',
          industryApplication: 'Used daily when debugging API calls in Chrome DevTools or collaborating on GitHub.',
          steps: ['Inspect Network tab in DevTools.', 'Test endpoints with curl.', 'Practice feature-branch PRs on GitHub.'],
          codeExample: `curl -i -X GET https://api.github.com/zen`,
          expectedResult: 'Clear understanding of headers, status codes, and payload inspection.',
          commonErrors: 'Returning 200 OK for failed requests instead of 400/401/404/422.',
          tools: ['Git', 'curl', 'Chrome DevTools'],
          prerequisites: 'Stage 1.',
          nextTopic: 'HTML5, CSS3 & Modern JavaScript',
          resources: [
            { label: 'MDN HTTP Overview', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview' },
            { label: 'Git Documentation', url: 'https://git-scm.com/doc' }
          ],
          knowledgeCheck: {
            question: 'Which HTTP status code indicates validation/semantic failure on submitted input?',
            options: ['422 Unprocessable Entity (or 400 Bad Request)', '201 Created', '304 Not Modified'],
            correctIndex: 0,
            explanation: '400/422 signal client input validation errors.'
          }
        })
      ]
    },
    {
      id: 'pyfs-react',
      number: 3,
      title: 'Modern Frontend & React',
      shortDesc: 'Semantic HTML, CSS Grid/Flexbox, ES6+ JS, React hooks, and routing.',
      status: 'current',
      estimatedTime: '4–5 Weeks',
      overview: 'Build responsive, accessible, component-driven web interfaces with React and modern CSS.',
      whyItMatters: 'Modern SaaS products expect snappy single-page experiences connected to REST APIs.',
      keyTakeaways: ['Responsive CSS Grid & Flexbox', 'React state, effects & forms', 'Client-side routing with React Router'],
      tools: ['HTML5', 'CSS3', 'JavaScript ES6+', 'React', 'Vite'],
      prerequisites: 'Stage 2.',
      topics: [
        makeTopic('pyfs-react-ui', 'React Components, Hooks & API State', 'current', '10–12 Hours', [
          { title: 'Component Composition & Props', summary: 'Splitting UIs into small, reusable components.' },
          { title: 'useState, useEffect & Fetch', summary: 'Managing loading, success, and error states cleanly.' },
          { title: 'React Router & Protected Views', summary: 'Multi-page navigation and URL params.' }
        ], {
          whatItIs: 'Declarative UI engineering with React components and browser state management.',
          whyItExists: 'Manual DOM manipulation becomes error-prone as interactive state grows.',
          explanation: 'React renders UI as a pure function of state. Lifting state cleanly and separating API calls into custom hooks keeps components maintainable.',
          industryApplication: 'Powers modern web dashboards, admin panels, and consumer SaaS apps.',
          steps: ['Build accessible form inputs.', 'Fetch data in useEffect with cleanup.', 'Route views with React Router.'],
          codeExample: null,
          exercise: 'Build a searchable, filterable table component in React.',
          assignment: 'Complete Project 2: Interactive Course & Task Frontend.',
          tools: ['React', 'Vite', 'React Router', 'CSS Modules'],
          prerequisites: 'HTML/CSS/JS basics.',
          nextTopic: 'PostgreSQL & Relational Modeling',
          resources: [
            { label: 'React Official Docs', url: 'https://react.dev/learn' },
            { label: 'MDN JavaScript Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' }
          ],
          knowledgeCheck: {
            question: 'Why must list items in React JSX include a unique stable key prop?',
            options: [
              'Helps React reconcile which items changed, were added, or removed',
              'Applies CSS border-radius',
              'Encrypts API requests'
            ],
            correctIndex: 0,
            explanation: 'Stable keys let React diff list updates accurately without losing input state.'
          }
        })
      ]
    },
    {
      id: 'pyfs-postgres',
      number: 4,
      title: 'PostgreSQL & Relational Modeling',
      shortDesc: 'Normalized schemas, foreign keys, indexes, transactions, and migrations.',
      status: 'upcoming',
      estimatedTime: '3 Weeks',
      overview: 'Design reliable relational databases in PostgreSQL and manage schema evolution with migrations.',
      whyItMatters: 'Data modeling mistakes are expensive to fix once an app has live users.',
      keyTakeaways: ['1:N and M:N relational modeling', 'B-Tree indexes & EXPLAIN ANALYZE', 'ACID transactions & Alembic migrations'],
      tools: ['PostgreSQL', 'SQL', 'Alembic', 'DBeaver'],
      prerequisites: 'Stages 1–2.',
      topics: [
        makeTopic('pyfs-pg-modeling', 'Schemas, Joins, Indexes & Migrations', 'upcoming', '8 Hours', [
          { title: 'Normalization & Constraints', summary: 'Primary keys, foreign keys, NOT NULL, and UNIQUE constraints.' },
          { title: 'Query Performance & Indexes', summary: 'Using EXPLAIN ANALYZE to spot sequential scans.' },
          { title: 'Schema Migrations', summary: 'Version-controlling DDL changes with Alembic or Django Migrations.' }
        ], {
          whatItIs: 'Relational database design, SQL querying, and schema versioning.',
          whyItExists: 'Enforces data consistency and fast lookups under concurrent writes.',
          explanation: 'Model entities cleanly, enforce constraints at the DB level rather than only in Python, and evolve tables safely via migrations.',
          industryApplication: 'Backbone of fintech, SaaS, e-commerce, and enterprise backends.',
          steps: ['Create normalized tables.', 'Add indexes on foreign keys and filter columns.', 'Generate and apply migrations.'],
          codeExample: `CREATE INDEX idx_enrollments_user_id ON enrollments(user_id);`,
          expectedResult: 'Indexed queries execute in milliseconds even as tables grow.',
          commonErrors: 'N+1 query loops in ORMs when fetching related rows without select_related/joinedload.',
          tools: ['PostgreSQL', 'SQL', 'Alembic'],
          prerequisites: 'Python basics.',
          nextTopic: 'Backend APIs with FastAPI & Django',
          resources: [
            { label: 'PostgreSQL Official Docs', url: 'https://www.postgresql.org/docs/current/' },
            { label: 'LearnDepth SQL Course', url: '/courses/introduction-to-sql' }
          ],
          knowledgeCheck: {
            question: 'What is the N+1 query problem in ORMs?',
            options: [
              'Issuing 1 query for parent rows plus N separate queries inside a loop for child rows',
              'Creating too many indexes',
              'Using UTF-8 encoding'
            ],
            correctIndex: 0,
            explanation: 'N+1 loops hammer the database; fix them with eager loading (JOINs / select_related).'
          }
        })
      ]
    },
    {
      id: 'pyfs-apis',
      number: 5,
      title: 'Backend APIs (FastAPI & Django)',
      shortDesc: 'RESTful routing, dependency injection, ORM persistence, and OpenAPI docs.',
      status: 'upcoming',
      estimatedTime: '4–5 Weeks',
      overview: 'Build clean, layered Python backends with FastAPI and Django REST Framework.',
      whyItMatters: 'FastAPI and Django are the two dominant Python web frameworks in industry.',
      keyTakeaways: ['Layered Router → Service → Repository pattern', 'Pydantic & DRF validation', 'Background tasks & pagination'],
      tools: ['FastAPI', 'Django', 'SQLAlchemy', 'Postman'],
      prerequisites: 'Stages 1–4.',
      topics: [
        makeTopic('pyfs-fastapi-django', 'FastAPI & Django REST Architecture', 'upcoming', '10–12 Hours', [
          { title: 'Dependency Injection in FastAPI', summary: 'Sharing DB sessions and current-user auth cleanly.' },
          { title: 'Django ORM & Admin', summary: 'Rapid CRUD, built-in admin, and DRF serializers.' },
          { title: 'Pagination & Filtering', summary: 'Limit/offset and cursor pagination for large lists.' }
        ], {
          whatItIs: 'Server-side web frameworks for building REST APIs in Python.',
          whyItExists: 'Handles routing, serialization, validation, and OpenAPI docs consistently.',
          explanation: 'Separate HTTP transport (routers/views) from business logic (services) and persistence (ORM/queries) so code stays testable.',
          industryApplication: 'Powers web backends, mobile app APIs, and AI microservices.',
          steps: ['Create CRUD router endpoints.', 'Inject DB sessions via Depends().', 'Return paginated JSON responses.'],
          codeExample: null,
          exercise: 'Build a paginated GET /courses endpoint with category filtering.',
          assignment: 'Complete Project 3: Authenticated REST API.',
          tools: ['FastAPI', 'Django', 'SQLAlchemy'],
          prerequisites: 'Python & PostgreSQL.',
          nextTopic: 'Authentication, Security & Testing',
          resources: [
            { label: 'FastAPI Official Docs', url: 'https://fastapi.tiangolo.com/' },
            { label: 'Django Official Docs', url: 'https://docs.djangoproject.com/' }
          ],
          knowledgeCheck: {
            question: 'Why separate business logic from route handlers in FastAPI/Django?',
            options: [
              'Makes logic reusable across CLI/background jobs and easier to unit test',
              'Disables OpenAPI docs',
              'Prevents PostgreSQL connections'
            ],
            correctIndex: 0,
            explanation: 'Service-layer separation decouples domain logic from HTTP transport.'
          }
        })
      ]
    },
    {
      id: 'pyfs-auth-test',
      number: 6,
      title: 'Auth, Security & Automated Testing',
      shortDesc: 'Password hashing, JWT/sessions, RBAC, and API integration tests.',
      status: 'upcoming',
      estimatedTime: '2–3 Weeks',
      overview: 'Secure web applications against common OWASP vulnerabilities and verify endpoints with automated tests.',
      whyItMatters: 'Security and automated testing are non-negotiable in production engineering.',
      keyTakeaways: ['bcrypt/Argon2 password hashing', 'JWT access/refresh & RBAC', 'Pytest TestClient integration tests'],
      tools: ['Pytest', 'passlib / Argon2', 'JWT', 'OWASP'],
      prerequisites: 'Stage 5.',
      topics: [
        makeTopic('pyfs-security', 'Auth, RBAC & Integration Testing', 'upcoming', '6–8 Hours', [
          { title: 'Argon2 / bcrypt Hashing', summary: 'Never store plaintext passwords; always salt and hash.' },
          { title: 'JWT & Role-Based Access', summary: 'Protecting admin vs learner endpoints.' },
          { title: 'FastAPI TestClient / Pytest', summary: 'Testing auth flows and edge cases automatically.' }
        ], {
          whatItIs: 'Authentication, authorization, and automated API verification.',
          whyItExists: 'Protects user data and catches regressions before shipping.',
          explanation: 'Hash credentials with Argon2/bcrypt, issue short-lived tokens, enforce authorization on every route, and test happy + failure paths.',
          industryApplication: 'Required for every production web application.',
          steps: ['Hash passwords on signup.', 'Verify JWT signature and expiry.', 'Write pytest integration tests.'],
          codeExample: null,
          exercise: 'Write a pytest test verifying unauthenticated requests return 401.',
          assignment: 'Add RBAC and integration tests to Project 3.',
          tools: ['pytest', 'Argon2', 'JWT'],
          prerequisites: 'FastAPI / Django.',
          nextTopic: 'Docker, CI/CD & Cloud Deployment',
          resources: [
            { label: 'FastAPI Security Docs', url: 'https://fastapi.tiangolo.com/tutorial/security/' }
          ],
          knowledgeCheck: {
            question: 'Which algorithm is appropriate for storing user passwords?',
            options: ['Argon2 or bcrypt (slow salted password hashes)', 'Plaintext', 'Base64 encoding'],
            correctIndex: 0,
            explanation: 'Base64 is encoding, not hashing; Argon2/bcrypt are slow, salted password-hashing algorithms.'
          }
        })
      ]
    },
    {
      id: 'pyfs-deploy',
      number: 7,
      title: 'Docker, CI/CD & Cloud Deployment',
      shortDesc: 'Multi-container Docker Compose, GitHub Actions CI, and production hosting.',
      status: 'upcoming',
      estimatedTime: '2–3 Weeks',
      overview: 'Containerize React + Python + PostgreSQL and automate lint/test/build pipelines on GitHub Actions.',
      whyItMatters: 'Modern teams ship via containers and automated CI checks.',
      keyTakeaways: ['Dockerfiles & Docker Compose', 'GitHub Actions test/build CI', 'Production HTTPS & env config'],
      tools: ['Docker', 'Docker Compose', 'GitHub Actions', 'Nginx'],
      prerequisites: 'Stages 1–6.',
      topics: [
        makeTopic('pyfs-docker-ci', 'Docker Compose & GitHub Actions', 'upcoming', '6–8 Hours', [
          { title: 'Multi-Service Docker Compose', summary: 'Orchestrating API, PostgreSQL, and frontend containers.' },
          { title: 'CI Pipelines', summary: 'Running ruff, pytest, and Vite build on every push.' }
        ], {
          whatItIs: 'Containerization and continuous integration for full stack apps.',
          whyItExists: 'Eliminates "works on my machine" bugs and automates quality gates.',
          explanation: 'Define reproducible environments in Docker Compose and run automated tests in GitHub Actions before merging.',
          industryApplication: 'Standard DevOps workflow in software engineering teams.',
          steps: ['Create backend & frontend Dockerfiles.', 'Wire Postgres volume in compose.yaml.', 'Add GitHub Actions CI workflow.'],
          codeExample: null,
          exercise: 'Run ruff and pytest inside a GitHub Actions workflow.',
          assignment: 'Complete Project 4: Full Stack SaaS Portal Capstone.',
          tools: ['Docker', 'GitHub Actions'],
          prerequisites: 'Stages 1–6.',
          nextTopic: 'Build Full Stack Capstone',
          resources: [
            { label: 'Docker Compose Docs', url: 'https://docs.docker.com/compose/' },
            { label: 'GitHub Actions Docs', url: 'https://docs.github.com/en/actions' }
          ],
          knowledgeCheck: {
            question: 'Why attach a named Docker volume to a PostgreSQL container?',
            options: [
              'Persists database data across container restarts and recreations',
              'Makes SQL queries run in the browser',
              'Compiles React'
            ],
            correctIndex: 0,
            explanation: 'Container filesystems are ephemeral; volumes persist data safely.'
          }
        })
      ]
    }
  ],
  skills: [
    { label: 'Python 3 & OOP', iconKey: 'code' },
    { label: 'React & Modern CSS', iconKey: 'globe' },
    { label: 'PostgreSQL & SQL', iconKey: 'database' },
    { label: 'FastAPI & Django', iconKey: 'layers' },
    { label: 'JWT Auth & Pytest', iconKey: 'shield' },
    { label: 'Docker & CI/CD', iconKey: 'workflow' }
  ],
  projects: [
    {
      id: 'pyfs-proj-1',
      title: 'Project 1: Typed CLI Budget & Expense Tracker',
      difficulty: 'Beginner',
      duration: '1 Week',
      stageRef: 'Stage 1',
      shortDesc: 'Modular Python CLI app with dataclasses, CSV/JSON export, and pytest unit suite.',
      problemStatement: 'Learners need a clean project practicing OOP, file I/O, and unit testing before web frameworks.',
      architecture: 'CLI Entry → Service Layer → JSON/CSV Repository + Pytest Suite.',
      dataRequirements: 'Local JSON/CSV store with typed transaction records.',
      technologies: ['Python', 'dataclasses', 'pytest'],
      deliverable: 'Tested Python CLI package.',
      requirements: ['Add/filter/summarize expenses', 'Input validation', '10+ pytest unit tests'],
      steps: ['Model Transaction dataclass', 'Implement storage & summary', 'Write pytest suite'],
      testing: 'pytest with edge cases (negative amounts, invalid dates).',
      deployment: 'Installable local Python package.',
      expectedOutput: 'Clean CLI tool passing all tests.'
    },
    {
      id: 'pyfs-proj-2',
      title: 'Project 2: Interactive Course & Task Dashboard',
      difficulty: 'Beginner–Intermediate',
      duration: '1–2 Weeks',
      stageRef: 'Stage 3',
      shortDesc: 'Responsive React SPA with live search, category filters, and client-side routing.',
      problemStatement: 'Users need fast, responsive interfaces with zero page-reload friction.',
      architecture: 'React SPA → Reusable Card/Filter Components → React Router.',
      dataRequirements: 'Structured client state + localStorage persistence.',
      technologies: ['React', 'Vite', 'CSS Modules', 'React Router'],
      deliverable: 'Deployed responsive React app.',
      requirements: ['Mobile-first responsive grid', 'Search & filter controls', 'Detail route'],
      steps: ['Build layout & cards', 'Wire search/filter state', 'Verify mobile responsiveness'],
      testing: 'Manual cross-viewport testing + production Vite build.',
      deployment: 'Static build deployment.',
      expectedOutput: 'Fast, responsive React web application.'
    },
    {
      id: 'pyfs-proj-3',
      title: 'Project 3: Authenticated FastAPI + PostgreSQL Service',
      difficulty: 'Intermediate',
      duration: '2 Weeks',
      stageRef: 'Stages 4–6',
      shortDesc: 'REST API with Alembic migrations, Argon2 password hashing, JWT auth, and pytest integration tests.',
      problemStatement: 'Web apps require secure multi-user data isolation and validated endpoints.',
      architecture: 'FastAPI Routers → Auth Dependency → Service Layer → SQLAlchemy + PostgreSQL.',
      dataRequirements: 'Users & Tasks/Items tables with foreign-key constraints and indexes.',
      technologies: ['FastAPI', 'PostgreSQL', 'Alembic', 'Pytest'],
      deliverable: 'Documented Swagger API with automated test suite.',
      requirements: ['Signup/Login with JWT', 'Role-protected CRUD', 'Integration tests'],
      steps: ['Create DB schema & migrations', 'Implement auth & CRUD', 'Write Pytest TestClient tests'],
      testing: 'Pytest suite covering auth 401/403 and CRUD persistence.',
      deployment: 'Dockerized API + Postgres.',
      expectedOutput: 'Production-ready REST API.'
    },
    {
      id: 'pyfs-proj-4',
      title: 'Project 4: Full Stack Learning & Project Portal (Capstone)',
      difficulty: 'Intermediate–Advanced',
      duration: '3 Weeks',
      stageRef: 'Stages 1–7',
      shortDesc: 'End-to-end React + FastAPI + PostgreSQL application orchestrated with Docker Compose and CI.',
      problemStatement: 'Demonstrate full-stack ownership from database schema to React UI and automated CI/CD.',
      architecture: 'React Frontend ↔ FastAPI REST API ↔ PostgreSQL, orchestrated via Docker Compose.',
      dataRequirements: 'Normalized multi-table PostgreSQL schema with migrations.',
      technologies: ['React', 'FastAPI', 'PostgreSQL', 'Docker', 'GitHub Actions'],
      deliverable: 'Deployed full stack application with CI.',
      requirements: ['Auth + CRUD + Search/Filter', 'Responsive UI', 'CI running lint + tests + build'],
      steps: ['Connect React UI to FastAPI', 'Configure Docker Compose', 'Set up GitHub Actions CI'],
      testing: 'Backend pytest + frontend production build in CI.',
      deployment: 'Cloud container deployment.',
      expectedOutput: 'Portfolio-grade full stack web product.'
    }
  ],
  careerOutcomes: [
    'Python Full Stack Developer',
    'Backend Python Engineer',
    'Full Stack Web Developer',
    'API & Platform Engineer'
  ],
  useCases: [
    { title: 'SaaS Web Platforms', description: 'Multi-tenant dashboards, billing, and user portals.', iconKey: 'globe' },
    { title: 'E-Commerce Backends', description: 'Catalogs, carts, orders, and inventory APIs.', iconKey: 'workflow' },
    { title: 'EdTech Portals', description: 'Courses, quizzes, and progress tracking.', iconKey: 'code' },
    { title: 'AI-Enabled Web Apps', description: 'Serving LLM/ML models behind fast Python & React UIs.', iconKey: 'cpu' }
  ],
  nextSteps: {
    title: 'Next Steps',
    description: 'Start building full stack applications step by step with our Python Full Stack course.',
    ctaLabel: 'Explore Python Full Stack Course →',
    ctaHref: '/courses/python-full-stack-development'
  },
  relatedSlugs: ['java-full-stack', 'ai-engineer', 'generative-ai']
};
