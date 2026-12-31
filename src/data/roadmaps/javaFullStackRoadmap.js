import javaFullStackImg from '../../assets/roadmap-java-full-stack.jpg';

const makeTopic = (id, title, status, estimatedTime, subtopics, detail, optional = false) => ({
  id,
  title,
  status,
  estimatedTime,
  optional,
  subtopics,
  detail
});

export const javaFullStackRoadmap = {
  slug: 'java-full-stack',
  categoryLabel: 'Career Learning Path',
  breadcrumbLabel: 'Java Full Stack',
  title: 'Java Full Stack Developer Roadmap',
  seoTitle: 'Java Full Stack Developer Roadmap | LearnDepth Academy',
  description:
    'Master Core Java 21, Data Structures & Algorithms, PostgreSQL & Spring Data JPA, Spring Boot REST APIs, Spring Security, React, and Docker microservices.',
  stagesCount: '7 Stages',
  projectsCount: '4 Industry Projects',
  difficulty: 'Beginner to Intermediate',
  duration: '6–8 Months',
  focusLabel: 'Industry Focused',
  heroImage: javaFullStackImg,
  heroAlt: '3D isometric Java Full Stack architecture with Java, Spring Boot, SQL, and API tiles',
  ctaCourseHref: '/courses/introduction-to-java-programming',
  stages: [
    {
      id: 'jfs-core-java',
      number: 1,
      title: 'Core Java 21, OOP & Streams',
      shortDesc: 'Strong typing, OOP, Collections, Streams, Records, and Maven/Gradle.',
      status: 'completed',
      estimatedTime: '4 Weeks',
      overview: 'Build mastery in Java syntax, object-oriented design, Collections Framework, and modern Java 17/21 features.',
      whyItMatters: 'Core Java OOP, equals/hashCode contracts, and Streams are tested in almost every Java interview.',
      keyTakeaways: ['Apply OOP & SOLID principles', 'Master List, Set, Map & Streams API', 'Manage builds with Maven/Gradle'],
      tools: ['Java 21', 'IntelliJ IDEA', 'Maven', 'JUnit 5'],
      prerequisites: 'Basic computer literacy.',
      topics: [
        makeTopic('jfs-oop-streams', 'OOP, Collections & Streams API', 'completed', '10 Hours', [
          { title: 'Interfaces, Records & Immutability', summary: 'Using Java records and interfaces for clean domain models.' },
          { title: 'Collections & Hashing Contracts', summary: 'Understanding ArrayList vs LinkedList and HashMap equals/hashCode.' },
          { title: 'Streams & Optional', summary: 'Functional data transformations without NullPointerExceptions.' }
        ], {
          whatItIs: 'Object-oriented and functional foundations of modern Java.',
          whyItExists: 'Enables large teams to build type-safe, maintainable enterprise services.',
          explanation: 'Model business entities with interfaces and records, store data in appropriate Collections, and transform streams declaratively.',
          industryApplication: 'Powers banking, insurance, e-commerce, and high-reliability enterprise backends.',
          steps: ['Create domain records and interfaces.', 'Practice HashMap grouping.', 'Write JUnit 5 tests.'],
          codeExample: `record Employee(String name, String dept) {}
var byDept = employees.stream().collect(Collectors.groupingBy(Employee::dept));`,
          expectedResult: 'Clean, null-safe Java business logic verified by JUnit 5.',
          commonErrors: 'Overriding equals() without overriding hashCode() when using objects as HashMap keys.',
          tools: ['Java 21', 'Maven', 'JUnit 5'],
          prerequisites: 'None.',
          nextTopic: 'Data Structures & Algorithms in Java',
          resources: [
            { label: 'Oracle Java Documentation', url: 'https://docs.oracle.com/en/java/' },
            { label: 'LearnDepth Java Course', url: '/courses/introduction-to-java-programming' }
          ],
          knowledgeCheck: {
            question: 'What happens if you override equals() on a Java class used as a HashMap key without overriding hashCode()?',
            options: [
              'Equal objects may land in different hash buckets and fail lookups',
              'The JVM refuses to compile',
              'Strings become mutable'
            ],
            correctIndex: 0,
            explanation: 'HashMap relies on hashCode() to locate the bucket before calling equals().'
          }
        })
      ]
    },
    {
      id: 'jfs-dsa',
      number: 2,
      title: 'DSA & Problem Solving',
      shortDesc: 'Big-O complexity, Arrays, Hashing, Trees, Graphs, and Recursion.',
      status: 'current',
      estimatedTime: '4 Weeks',
      overview: 'Develop algorithmic problem-solving patterns for product and enterprise engineering interviews.',
      whyItMatters: 'DSA rounds evaluate how efficiently you reason about time and memory trade-offs.',
      keyTakeaways: ['Analyze Big-O time & space', 'Master Two Pointers, Sliding Window & Hashing', 'Implement Trees, BFS/DFS & DP'],
      tools: ['Java', 'JUnit 5'],
      prerequisites: 'Stage 1.',
      topics: [
        makeTopic('jfs-dsa-core', 'Core Patterns & Complexity', 'current', '12 Hours', [
          { title: 'Two Pointers & Sliding Window', summary: 'Linear-time array/string subarray problems.' },
          { title: 'Stacks, Queues & Binary Trees', summary: 'BFS level-order and DFS recursive traversals.' }
        ], {
          whatItIs: 'Algorithmic patterns and data structures for efficient computation.',
          whyItExists: 'Turns O(n^2) brute-force solutions into O(n) or O(n log n) production code.',
          explanation: 'Recognize problem structures (sorted arrays, frequency maps, tree hierarchies) and apply standard patterns.',
          industryApplication: 'Tested in technical interviews and used in caching, indexing, and scheduling.',
          steps: ['Trace time/space complexity.', 'Solve 20 core array/map/tree problems.', 'Write JUnit edge-case tests.'],
          codeExample: null,
          exercise: 'Implement BFS level-order traversal on a binary tree using ArrayDeque.',
          assignment: 'Complete 20 curated DSA problems in Java.',
          tools: ['Java', 'JUnit 5'],
          prerequisites: 'Stage 1.',
          nextTopic: 'SQL & Spring Data JPA',
          resources: [{ label: 'LearnDepth DSA Program', url: '/programs/dsa' }],
          knowledgeCheck: {
            question: 'Which Java class is recommended for implementing a Queue or Stack instead of legacy java.util.Stack?',
            options: ['ArrayDeque', 'Vector', 'Hashtable'],
            correctIndex: 0,
            explanation: 'ArrayDeque is faster and not burdened by legacy synchronization overhead.'
          }
        })
      ]
    },
    {
      id: 'jfs-jpa',
      number: 3,
      title: 'SQL, PostgreSQL & Spring Data JPA',
      shortDesc: 'Relational modeling, Hibernate/JPA entities, transactions, and Flyway.',
      status: 'upcoming',
      estimatedTime: '3 Weeks',
      overview: 'Persist Java domain objects into PostgreSQL/MySQL cleanly using Spring Data JPA and Flyway migrations.',
      whyItMatters: 'Enterprise systems depend on ACID transactions and leak-free database queries.',
      keyTakeaways: ['Normalized SQL schemas & joins', '@Entity relationships & FetchType', 'Flyway versioned migrations'],
      tools: ['PostgreSQL', 'Spring Data JPA', 'Hibernate', 'Flyway'],
      prerequisites: 'Stages 1–2.',
      topics: [
        makeTopic('jfs-jpa-mapping', 'JPA Entities, Transactions & Flyway', 'upcoming', '8 Hours', [
          { title: 'Entity Mapping & Relationships', summary: '@OneToMany, @ManyToOne, and avoiding LazyInitializationException.' },
          { title: '@Transactional Boundaries', summary: 'Ensuring atomic multi-table updates.' }
        ], {
          whatItIs: 'Object-relational mapping and transactional database management in Spring.',
          whyItExists: 'Reduces boilerplate JDBC code while preserving transactional safety.',
          explanation: 'Map tables to JPA entities, use DTO projections for read queries, and manage schema changes via Flyway SQL scripts.',
          industryApplication: 'Standard persistence layer across enterprise Java backends.',
          steps: ['Write Flyway V1__init.sql.', 'Create @Entity classes & JpaRepository.', 'Use @Transactional on service methods.'],
          codeExample: null,
          exercise: 'Write a JPQL join-fetch query to eliminate an N+1 query.',
          assignment: 'Complete Project 2: Inventory Persistence Service.',
          tools: ['PostgreSQL', 'Spring Data JPA', 'Flyway'],
          prerequisites: 'Core Java & SQL.',
          nextTopic: 'Spring Boot & RESTful Architecture',
          resources: [
            { label: 'Spring Data JPA Docs', url: 'https://spring.io/projects/spring-data-jpa' },
            { label: 'LearnDepth SQL Course', url: '/courses/introduction-to-sql' }
          ],
          knowledgeCheck: {
            question: 'Why prefer FetchType.LAZY on @ManyToOne / @OneToMany associations?',
            options: [
              'Avoids loading entire object graphs unnecessarily on every query',
              'Disables SQL joins',
              'Deletes foreign keys'
            ],
            correctIndex: 0,
            explanation: 'LAZY loading prevents fetching unused related tables unless explicitly needed.'
          }
        })
      ]
    },
    {
      id: 'jfs-spring-boot',
      number: 4,
      title: 'Spring Boot & REST Architecture',
      shortDesc: 'IoC/DI, @RestController, Bean Validation, DTOs, and OpenAPI.',
      status: 'upcoming',
      estimatedTime: '4–5 Weeks',
      overview: 'Build layered REST APIs with Spring Boot, constructor injection, Bean Validation, and global exception handling.',
      whyItMatters: 'Spring Boot is the global standard for enterprise Java backend development.',
      keyTakeaways: ['Constructor Dependency Injection', 'DTOs & @Valid Bean Validation', '@RestControllerAdvice error responses'],
      tools: ['Spring Boot 3', 'Jakarta Validation', 'SpringDoc OpenAPI'],
      prerequisites: 'Stages 1–3.',
      topics: [
        makeTopic('jfs-spring-rest', 'Layered Spring Boot REST APIs', 'upcoming', '10 Hours', [
          { title: 'Controller → Service → Repository', summary: 'Clean separation of HTTP, business rules, and persistence.' },
          { title: 'Global Exception Handling', summary: 'Returning RFC-7807 ProblemDetail JSON on 400/404 errors.' }
        ], {
          whatItIs: 'Production REST API architecture in Spring Boot 3.',
          whyItExists: 'Enforces consistent validation, error formats, and testable service beans.',
          explanation: 'Accept validated request DTOs in @RestController, delegate to @Service beans via constructor injection, and map entities to response DTOs.',
          industryApplication: 'Powers high-throughput enterprise APIs and banking backends.',
          steps: ['Define Request/Response records.', 'Add @Valid constraints.', 'Handle exceptions in @RestControllerAdvice.'],
          codeExample: null,
          exercise: 'Build a paginated /api/v1/courses endpoint with Spring Data Pageable.',
          assignment: 'Complete Project 3: Secured E-Commerce REST API.',
          tools: ['Spring Boot 3', 'Maven', 'Postman'],
          prerequisites: 'JPA & Core Java.',
          nextTopic: 'Spring Security, JWT & Testing',
          resources: [{ label: 'Spring Boot Official Docs', url: 'https://spring.io/projects/spring-boot' }],
          knowledgeCheck: {
            question: 'Why use constructor injection instead of field @Autowired in Spring?',
            options: [
              'Allows immutable final fields and easy unit testing without a Spring container',
              'Disables dependency injection',
              'Slows down startup'
            ],
            correctIndex: 0,
            explanation: 'Constructor injection makes dependencies explicit, final, and trivial to mock in unit tests.'
          }
        })
      ]
    },
    {
      id: 'jfs-security-test',
      number: 5,
      title: 'Spring Security, JWT & Testing',
      shortDesc: 'SecurityFilterChain, BCrypt, JWT authentication, and MockMvc tests.',
      status: 'upcoming',
      estimatedTime: '3 Weeks',
      overview: 'Protect endpoints with Spring Security 6, stateless JWT tokens, and automated MockMvc/Testcontainers tests.',
      whyItMatters: 'Enterprise Java roles require solid security and integration-testing proficiency.',
      keyTakeaways: ['Spring Security 6 FilterChain', 'Role-based @PreAuthorize', 'MockMvc & Mockito tests'],
      tools: ['Spring Security', 'JUnit 5', 'Mockito', 'MockMvc'],
      prerequisites: 'Stage 4.',
      topics: [
        makeTopic('jfs-sec-jwt', 'Spring Security 6 & Integration Tests', 'upcoming', '8 Hours', [
          { title: 'Stateless JWT Filter', summary: 'Validating Bearer tokens and populating SecurityContext.' },
          { title: 'MockMvc API Testing', summary: 'Testing HTTP status codes, JSON payloads, and auth guards.' }
        ], {
          whatItIs: 'Authentication, authorization, and automated test coverage for Spring Boot.',
          whyItExists: 'Prevents unauthorized access and verifies security rules automatically.',
          explanation: 'Configure stateless SecurityFilterChain, hash passwords with BCryptPasswordEncoder, and test endpoints with MockMvc.',
          industryApplication: 'Standard security pattern in enterprise Java applications.',
          steps: ['Configure SecurityFilterChain.', 'Implement JWT filter.', 'Write MockMvc tests for 401/403/200.'],
          codeExample: null,
          exercise: 'Write a MockMvc test confirming /api/admin returns 403 for USER role.',
          assignment: 'Add JWT security and MockMvc tests to Project 3.',
          tools: ['Spring Security', 'MockMvc', 'Mockito'],
          prerequisites: 'Spring Boot REST.',
          nextTopic: 'React Frontend Integration',
          resources: [{ label: 'Spring Security Docs', url: 'https://spring.io/projects/spring-security' }],
          knowledgeCheck: {
            question: 'Which HTTP status code should be returned when an authenticated user lacks the required role?',
            options: ['403 Forbidden', '200 OK', '404 Not Found'],
            correctIndex: 0,
            explanation: '401 means unauthenticated; 403 means authenticated but unauthorized.'
          }
        })
      ]
    },
    {
      id: 'jfs-react',
      number: 6,
      title: 'Modern React Frontend Integration',
      shortDesc: 'React components, TypeScript/JS, CORS, and connecting to Spring Boot.',
      status: 'upcoming',
      estimatedTime: '3–4 Weeks',
      overview: 'Build responsive React interfaces that consume your Spring Boot REST APIs cleanly.',
      whyItMatters: 'Full stack Java engineers bridge backend APIs with polished React UIs.',
      keyTakeaways: ['React hooks & form state', 'CORS configuration in Spring', 'Token-authenticated API clients'],
      tools: ['React', 'Vite', 'CSS Modules'],
      prerequisites: 'Stage 5.',
      topics: [
        makeTopic('jfs-react-cors', 'React + Spring Boot Integration', 'upcoming', '8 Hours', [
          { title: 'API Fetch Wrapper', summary: 'Attaching Authorization headers and handling 401 redirects.' },
          { title: 'Spring CORS Configuration', summary: 'Allowing frontend origin safely via CorsConfigurationSource.' }
        ], {
          whatItIs: 'Connecting a modern React SPA to a Spring Boot backend.',
          whyItExists: 'Completes the end-to-end full stack delivery loop.',
          explanation: 'Configure CORS cleanly in Spring Security, create a typed API client in React, and render loading/error/empty states.',
          industryApplication: 'Widely used in enterprise portals and SaaS dashboards.',
          steps: ['Allow frontend origin in CORS config.', 'Fetch paginated endpoints in React.', 'Handle form validation errors.'],
          codeExample: null,
          exercise: 'Connect a React job-search filter to a Spring Boot GET endpoint.',
          assignment: 'Build the React frontend for Project 4.',
          tools: ['React', 'Vite', 'Spring Boot'],
          prerequisites: 'Spring Boot & basic JS.',
          nextTopic: 'Docker, Microservices & CI/CD',
          resources: [{ label: 'React Official Docs', url: 'https://react.dev/learn' }],
          knowledgeCheck: {
            question: 'Where should CORS headers be configured when using Spring Security?',
            options: [
              'In Spring Security’s HttpSecurity.cors() configuration so preflight OPTIONS requests pass',
              'Inside index.html <meta> tags',
              'In CSS Modules'
            ],
            correctIndex: 0,
            explanation: 'Spring Security intercepts requests before controllers; CORS must be enabled in SecurityFilterChain.'
          }
        })
      ]
    },
    {
      id: 'jfs-docker-micro',
      number: 7,
      title: 'Docker, Microservices & CI/CD',
      shortDesc: 'Multi-stage Java Docker builds, Docker Compose, Actuator, and CI.',
      status: 'upcoming',
      estimatedTime: '2–3 Weeks',
      overview: 'Package Spring Boot + React + PostgreSQL with Docker and expose Spring Boot Actuator health checks.',
      whyItMatters: 'Cloud-native Java services run in containers with automated health probes.',
      keyTakeaways: ['Multi-stage Maven + JRE Dockerfile', 'Spring Boot Actuator /actuator/health', 'GitHub Actions build & test'],
      tools: ['Docker', 'Spring Actuator', 'GitHub Actions'],
      prerequisites: 'Stages 1–6.',
      topics: [
        makeTopic('jfs-docker', 'Multi-Stage Docker & Actuator', 'upcoming', '6 Hours', [
          { title: 'Slim JRE Runtime Images', summary: 'Building JAR in Maven stage and copying only the JAR to JRE-alpine.' },
          { title: 'Actuator Health & Metrics', summary: 'Exposing /actuator/health for container orchestrators.' }
        ], {
          whatItIs: 'Containerizing and monitoring Spring Boot services.',
          whyItExists: 'Reduces image size from ~800 MB to ~200 MB and enables automated readiness probes.',
          explanation: 'Use a two-stage Dockerfile (JDK/Maven build → JRE runtime) and wire Spring Actuator health checks.',
          industryApplication: 'Standard cloud deployment pattern for Java microservices.',
          steps: ['Add spring-boot-starter-actuator.', 'Write 2-stage Dockerfile.', 'Compose API + Postgres + UI.'],
          codeExample: null,
          exercise: 'Compare single-stage vs multi-stage Docker image sizes.',
          assignment: 'Complete Project 4: Enterprise Job Portal Capstone.',
          tools: ['Docker', 'Spring Actuator', 'GitHub Actions'],
          prerequisites: 'Stages 1–6.',
          nextTopic: 'Build Enterprise Capstone',
          resources: [{ label: 'Docker Java Guide', url: 'https://docs.docker.com/language/java/' }],
          knowledgeCheck: {
            question: 'Why use a multi-stage Dockerfile for Java Spring Boot apps?',
            options: [
              'Excludes Maven and source files from the final runtime image, keeping it small and secure',
              'Disables JVM garbage collection',
              'Replaces PostgreSQL'
            ],
            correctIndex: 0,
            explanation: 'Multi-stage builds keep only the compiled JAR and JRE in the production image.'
          }
        })
      ]
    }
  ],
  skills: [
    { label: 'Core Java 21 & OOP', iconKey: 'code' },
    { label: 'DSA & Problem Solving', iconKey: 'cpu' },
    { label: 'Spring Boot 3 & Security', iconKey: 'shield' },
    { label: 'PostgreSQL & JPA', iconKey: 'database' },
    { label: 'React Frontend', iconKey: 'globe' },
    { label: 'Docker & CI/CD', iconKey: 'workflow' }
  ],
  projects: [
    {
      id: 'jfs-proj-1',
      title: 'Project 1: Modular Library & Ledger System',
      difficulty: 'Beginner',
      duration: '1 Week',
      stageRef: 'Stages 1–2',
      shortDesc: 'Core Java application applying OOP, Streams, custom exceptions, and JUnit 5 tests.',
      problemStatement: 'Practice clean Java domain modeling and collections before introducing frameworks.',
      architecture: 'Main CLI → Service Classes → In-Memory/File Repository + JUnit 5.',
      dataRequirements: 'Typed Java Records & Map-backed indexes.',
      technologies: ['Java 21', 'Maven', 'JUnit 5'],
      deliverable: 'Tested Maven Java project.',
      requirements: ['Search & borrow tracking', 'Custom exceptions', '10+ JUnit tests'],
      steps: ['Design interfaces & records', 'Implement service logic', 'Add JUnit suite'],
      testing: 'mvn test passing all unit cases.',
      deployment: 'Executable JAR.',
      expectedOutput: 'Clean OOP Java repository.'
    },
    {
      id: 'jfs-proj-2',
      title: 'Project 2: Spring Data JPA Inventory Service',
      difficulty: 'Intermediate',
      duration: '2 Weeks',
      stageRef: 'Stage 3',
      shortDesc: 'Relational persistence layer with Flyway migrations, JPA relationships, and pagination.',
      problemStatement: 'Prevent N+1 queries and schema drift in multi-table enterprise data.',
      architecture: 'Spring Service → JpaRepository → Flyway → PostgreSQL.',
      dataRequirements: 'Categories, Products, and StockMovements tables with foreign keys.',
      technologies: ['Spring Data JPA', 'PostgreSQL', 'Flyway'],
      deliverable: 'Database-backed Spring module.',
      requirements: ['Flyway migrations', 'Paginated queries', 'Transactional stock updates'],
      steps: ['Write Flyway SQL', 'Map JPA entities', 'Verify queries'],
      testing: 'DataJpaTest slice tests.',
      deployment: 'Dockerized Postgres.',
      expectedOutput: 'Validated persistence layer.'
    },
    {
      id: 'jfs-proj-3',
      title: 'Project 3: Secured E-Commerce REST API',
      difficulty: 'Intermediate',
      duration: '2–3 Weeks',
      stageRef: 'Stages 4–5',
      shortDesc: 'Spring Boot 3 API with JWT authentication, RBAC, Bean Validation, and MockMvc tests.',
      problemStatement: 'Protect customer and admin endpoints with stateless security and strict DTO validation.',
      architecture: 'SecurityFilterChain → RestController → Service → Repository → PostgreSQL.',
      dataRequirements: 'Users, Roles, Products, and Orders tables.',
      technologies: ['Spring Boot 3', 'Spring Security', 'JWT', 'MockMvc'],
      deliverable: 'Secured OpenAPI-documented backend.',
      requirements: ['JWT login/signup', 'Admin vs Customer RBAC', 'MockMvc test suite'],
      steps: ['Build DTOs & controllers', 'Configure JWT Security', 'Write MockMvc tests'],
      testing: 'MockMvc tests for auth & validation.',
      deployment: 'Dockerized Spring Boot API.',
      expectedOutput: 'Production-ready Java REST API.'
    },
    {
      id: 'jfs-proj-4',
      title: 'Project 4: Enterprise Job & Internship Portal (Capstone)',
      difficulty: 'Intermediate–Advanced',
      duration: '3 Weeks',
      stageRef: 'Stages 1–7',
      shortDesc: 'React SPA + Spring Boot 3 + PostgreSQL packaged in multi-stage Docker with CI.',
      problemStatement: 'Deliver a full-stack enterprise web platform from database migrations to React UI.',
      architecture: 'React UI ↔ Spring Boot REST API (JWT + Actuator) ↔ PostgreSQL.',
      dataRequirements: 'Users, Companies, Jobs, and Applications tables.',
      technologies: ['React', 'Spring Boot 3', 'PostgreSQL', 'Docker'],
      deliverable: 'Full stack deployed capstone.',
      requirements: ['Role-based dashboards', 'Search & filter jobs', 'Multi-stage Dockerfile'],
      steps: ['Integrate React with API', 'Configure CORS & Actuator', 'Containerize & add CI'],
      testing: 'Backend MockMvc + frontend Vite build.',
      deployment: 'Docker Compose deployment.',
      expectedOutput: 'Complete Java Full Stack portfolio project.'
    }
  ],
  careerOutcomes: [
    'Java Full Stack Developer',
    'Java Backend Engineer',
    'Spring Boot Developer',
    'Software Development Engineer (SDE)'
  ],
  useCases: [
    { title: 'Banking & FinTech', description: 'High-integrity payment, ledger, and settlement backends.', iconKey: 'shield' },
    { title: 'Enterprise ERP & SaaS', description: 'Modular business platforms with strict RBAC.', iconKey: 'layers' },
    { title: 'E-Commerce Systems', description: 'Order, catalog, and inventory microservices.', iconKey: 'workflow' },
    { title: 'Cloud Microservices', description: 'Containerized distributed Java services.', iconKey: 'globe' }
  ],
  nextSteps: {
    title: 'Next Steps',
    description: 'Start building your Java foundation and move toward Spring Boot full stack engineering.',
    ctaLabel: 'Explore Java Programming Course →',
    ctaHref: '/courses/introduction-to-java-programming'
  },
  relatedSlugs: ['python-full-stack', 'ai-engineer', 'data-analyst']
};
