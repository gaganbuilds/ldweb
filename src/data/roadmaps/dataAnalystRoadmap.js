import dataAnalystImg from '../../assets/roadmap-data-analyst.jpg';

const makeTopic = (id, title, status, estimatedTime, subtopics, detail, optional = false) => ({
  id,
  title,
  status,
  estimatedTime,
  optional,
  subtopics,
  detail
});

export const dataAnalystRoadmap = {
  slug: 'data-analyst',
  categoryLabel: 'Career Learning Path',
  breadcrumbLabel: 'Data Analyst',
  title: 'Data Analyst Learning Roadmap',
  seoTitle: 'Data Analyst Learning Roadmap | LearnDepth Academy',
  description:
    'Master business statistics, Excel data modeling, SQL analytics & window functions, Python & Pandas EDA, Power BI dashboards, and executive storytelling.',
  stagesCount: '6 Stages',
  projectsCount: '4 Industry Projects',
  difficulty: 'Beginner Friendly',
  duration: '4–6 Months',
  focusLabel: 'Industry Focused',
  heroImage: dataAnalystImg,
  heroAlt: '3D isometric Data Analytics studio with dashboards, SQL databases, and charts',
  ctaCourseHref: '/courses/data-science',
  stages: [
    {
      id: 'da-stats',
      number: 1,
      title: 'Business Math, KPIs & Statistics',
      shortDesc: 'Distributions, mean vs median, percentiles, correlation, and A/B basics.',
      status: 'completed',
      estimatedTime: '2 Weeks',
      overview: 'Build statistical literacy so you never misinterpret averages, percentages, or noisy trends.',
      whyItMatters: 'Wrong metric definitions lead to flawed business decisions.',
      keyTakeaways: ['Mean vs Median & IQR', 'Rates, ratios & cohort retention', 'Hypothesis testing & p-value intuition'],
      tools: ['Statistics', 'KPI Frameworks'],
      prerequisites: 'Basic arithmetic.',
      topics: [
        makeTopic('da-stats-core', 'Descriptive Stats & KPI Framing', 'completed', '5–6 Hours', [
          { title: 'Central Tendency & Skew', summary: 'Why median & p90 beat mean on revenue and latency data.' },
          { title: 'North Star & Guardrail KPIs', summary: 'Pairing conversion rate with refund/churn guardrails.' }
        ], {
          whatItIs: 'Foundational statistical reasoning for business analytics.',
          whyItExists: 'Prevents Simpson’s paradox, survivorship bias, and misleading averages.',
          explanation: 'Learn when to use median vs mean, how to segment metrics by cohort, and how to state clear statistical hypotheses.',
          industryApplication: 'Used in product analytics, growth marketing, and finance reviews.',
          steps: ['Check data distributions before averaging.', 'Segment metrics by user cohort.', 'Define clear A/B success criteria.'],
          codeExample: null,
          exercise: 'Compare mean vs median on a skewed order-value dataset.',
          assignment: 'Define 5 KPIs for a subscription EdTech platform.',
          tools: ['Statistics', 'Spreadsheets'],
          prerequisites: 'None.',
          nextTopic: 'Spreadsheets & Data Modeling',
          resources: [{ label: 'Data Science Program', url: '/courses/data-science' }],
          knowledgeCheck: {
            question: 'Why should an A/B test define a guardrail metric alongside a conversion metric?',
            options: [
              'Ensures higher clicks do not come at the cost of higher refunds or latency',
              'Doubles SQL query time',
              'Removes charts'
            ],
            correctIndex: 0,
            explanation: 'Guardrail metrics catch unintended negative side effects.'
          }
        })
      ]
    },
    {
      id: 'da-excel',
      number: 2,
      title: 'Spreadsheets & Data Modeling',
      shortDesc: 'XLOOKUP, SUMIFS, Pivot Tables, Power Query, and data cleaning.',
      status: 'completed',
      estimatedTime: '2 Weeks',
      overview: 'Clean tabular data and build dynamic summary workbooks rapidly in Excel or Google Sheets.',
      whyItMatters: 'Spreadsheets remain the universal language of business stakeholders.',
      keyTakeaways: ['XLOOKUP / INDEX-MATCH', 'Dynamic Pivot Tables & Slicers', 'Power Query repeatable cleaning'],
      tools: ['Excel', 'Google Sheets', 'Power Query'],
      prerequisites: 'Stage 1.',
      topics: [
        makeTopic('da-excel-pivots', 'Formulas, Pivots & Power Query', 'completed', '6 Hours', [
          { title: 'XLOOKUP & Conditional Aggregations', summary: 'Joining lookup tables and computing segmented KPIs.' },
          { title: 'Pivot Tables & Slicers', summary: 'Interactive multi-dimensional summaries without code.' }
        ], {
          whatItIs: 'Rapid tabular data cleaning and aggregation in spreadsheets.',
          whyItExists: 'Allows analysts to answer ad-hoc stakeholder questions in minutes.',
          explanation: 'Use Power Query for repeatable cleaning steps and Pivot Tables + Slicers for interactive exploration.',
          industryApplication: 'Daily workflow in finance, operations, and sales ops.',
          steps: ['Trim whitespace and fix date types.', 'Join lookup columns with XLOOKUP.', 'Build a Pivot summary.'],
          codeExample: `=SUMIFS(Orders[Amount], Orders[Region], "South", Orders[Status], "Paid")`,
          expectedResult: 'Accurate conditional totals updating dynamically.',
          commonErrors: 'Mixing text-formatted dates with true date serials.',
          tools: ['Excel', 'Google Sheets'],
          prerequisites: 'Stage 1.',
          nextTopic: 'SQL Analytics & Window Functions',
          resources: [{ label: 'Data Science Course', url: '/courses/data-science' }],
          knowledgeCheck: {
            question: 'What is Power Query in Excel used for?',
            options: [
              'Building repeatable, automated ETL cleaning steps on raw files',
              'Training neural networks',
              'Writing React CSS'
            ],
            correctIndex: 0,
            explanation: 'Power Query records repeatable import and transformation steps.'
          }
        })
      ]
    },
    {
      id: 'da-sql',
      number: 3,
      title: 'SQL Analytics & Window Functions',
      shortDesc: 'SELECT, JOINs, GROUP BY, CTEs, CASE, and Window Functions.',
      status: 'current',
      estimatedTime: '4 Weeks',
      overview: 'Query multi-million-row relational databases directly using PostgreSQL/MySQL.',
      whyItMatters: 'SQL is the single most tested technical skill in Data Analyst interviews.',
      keyTakeaways: ['INNER/LEFT JOINs & anti-joins', 'CTEs & subqueries', 'ROW_NUMBER, RANK, LAG & running totals'],
      tools: ['PostgreSQL', 'MySQL', 'DBeaver'],
      prerequisites: 'Stages 1–2.',
      topics: [
        makeTopic('da-sql-windows', 'CTEs, Joins & Window Functions', 'current', '10–12 Hours', [
          { title: 'Multi-Table Joins & Filtering', summary: 'Understanding WHERE vs ON in LEFT JOINs.' },
          { title: 'CTEs (WITH clauses)', summary: 'Breaking complex queries into readable logical steps.' },
          { title: 'Window Functions (OVER)', summary: 'Computing ranks, moving averages, and MoM growth without collapsing rows.' }
        ], {
          whatItIs: 'Analytical SQL querying across normalized relational tables.',
          whyItExists: 'Computes complex cohort, funnel, and ranking metrics directly inside the database.',
          explanation: 'Use CTEs to stage intermediate aggregations and OVER (PARTITION BY ... ORDER BY ...) to rank or compare rows across time.',
          industryApplication: 'Powers retention analysis, revenue reporting, and funnel diagnostics.',
          steps: ['Stage monthly revenue in a CTE.', 'Compute previous month via LAG().', 'Calculate MoM % growth.'],
          codeExample: `WITH monthly_rev AS (
  SELECT DATE_TRUNC('month', paid_at) AS month, SUM(amount) AS revenue
  FROM payments GROUP BY 1
)
SELECT month, revenue,
       LAG(revenue) OVER (ORDER BY month) AS prev_month
FROM monthly_rev;`,
          expectedResult: 'Month-by-month revenue alongside prior-month comparison.',
          commonErrors: 'Putting a right-table filter in WHERE instead of ON during a LEFT JOIN (turning it into an INNER JOIN).',
          tools: ['PostgreSQL', 'DBeaver'],
          prerequisites: 'Stages 1–2.',
          nextTopic: 'Python & Pandas Exploratory Analysis',
          resources: [
            { label: 'PostgreSQL Window Functions Docs', url: 'https://www.postgresql.org/docs/current/tutorial-window.html' },
            { label: 'LearnDepth SQL Course', url: '/courses/introduction-to-sql' }
          ],
          knowledgeCheck: {
            question: 'How does a Window Function differ from GROUP BY?',
            options: [
              'Window functions keep individual rows intact while computing across a related partition',
              'Window functions delete duplicate tables',
              'GROUP BY cannot sum numbers'
            ],
            correctIndex: 0,
            explanation: 'GROUP BY collapses rows per group; OVER() computes aggregates while preserving row granularity.'
          }
        })
      ]
    },
    {
      id: 'da-python',
      number: 4,
      title: 'Python, Pandas & EDA',
      shortDesc: 'DataFrames, cleaning, merging, groupbys, and exploratory plots.',
      status: 'upcoming',
      estimatedTime: '3–4 Weeks',
      overview: 'Automate data cleaning, handle messy exports, and run exploratory analysis in Python + Pandas.',
      whyItMatters: 'Python handles large datasets and complex transformations that break spreadsheets.',
      keyTakeaways: ['Pandas DataFrames & indexing', 'Missing values & type coercion', 'Matplotlib/Seaborn EDA plots'],
      tools: ['Python', 'Pandas', 'NumPy', 'Jupyter'],
      prerequisites: 'Stage 3.',
      topics: [
        makeTopic('da-pandas-eda', 'Pandas Cleaning & Exploratory Analysis', 'upcoming', '10 Hours', [
          { title: 'GroupBy & Pivot in Pandas', summary: 'Aggregating multi-index summaries programmatically.' },
          { title: 'Data Quality Audits', summary: 'Detecting nulls, duplicates, and impossible outliers.' }
        ], {
          whatItIs: 'Programmatic data wrangling and exploratory visualization in Python.',
          whyItExists: 'Reproducible notebooks replace manual copy-paste spreadsheet steps.',
          explanation: 'Load CSV/SQL data into Pandas, audit nulls/duplicates, merge dimension tables, and plot distributions.',
          industryApplication: 'Used in product analytics, churn investigations, and automated reporting.',
          steps: ['Inspect df.info() and df.isna().sum().', 'Standardize dates with pd.to_datetime().', 'Group and plot key segments.'],
          codeExample: null,
          exercise: 'Compute churn rate by signup month using Pandas groupby.',
          assignment: 'Complete Project 3: Customer Churn EDA Notebook.',
          tools: ['Python', 'Pandas', 'Jupyter'],
          prerequisites: 'SQL basics.',
          nextTopic: 'BI Dashboards & Storytelling',
          resources: [
            { label: 'Pandas Official Docs', url: 'https://pandas.pydata.org/docs/' },
            { label: 'LearnDepth Data Science Course', url: '/courses/data-science' }
          ],
          knowledgeCheck: {
            question: 'Which Pandas function converts string date columns into datetime objects?',
            options: ['pd.to_datetime()', 'pd.read_sql()', 'df.describe()'],
            correctIndex: 0,
            explanation: 'pd.to_datetime() parses string timestamps into datetime64 columns for time-series slicing.'
          }
        })
      ]
    },
    {
      id: 'da-bi',
      number: 5,
      title: 'BI Dashboards & Data Storytelling',
      shortDesc: 'Star schema modeling, DAX/calculated fields, and visual design.',
      status: 'upcoming',
      estimatedTime: '3 Weeks',
      overview: 'Build clean, executive-ready dashboards in Power BI or Tableau.',
      whyItMatters: 'Dashboards turn raw SQL/Python outputs into self-serve decision tools.',
      keyTakeaways: ['Fact vs Dimension Star Schema', 'DAX measures & YoY calculations', 'Visual hierarchy & chart selection'],
      tools: ['Power BI', 'Tableau', 'DAX'],
      prerequisites: 'Stages 1–4.',
      topics: [
        makeTopic('da-bi-star', 'Star Schema & Executive Dashboards', 'upcoming', '8 Hours', [
          { title: 'Fact & Dimension Tables', summary: 'Separating transaction events from lookup attributes.' },
          { title: 'Choosing the Right Chart', summary: 'Line for trends, bar for comparisons, avoiding cluttered pie charts.' }
        ], {
          whatItIs: 'Semantic data modeling and visual storytelling in BI tools.',
          whyItExists: 'Flat wide tables duplicate strings and break filter propagation in BI tools.',
          explanation: 'Model clean 1:N relationships from Dimension tables to Fact tables, write reusable DAX measures, and design scannable layouts.',
          industryApplication: 'Core skill for BI Analysts and Analytics Consultants.',
          steps: ['Build Star Schema relationships.', 'Create core revenue/margin measures.', 'Add interactive date & region slicers.'],
          codeExample: null,
          exercise: 'Redesign a cluttered 8-slice pie chart into a sorted horizontal bar chart.',
          assignment: 'Complete Project 4: Executive Revenue Power BI Dashboard.',
          tools: ['Power BI', 'Tableau'],
          prerequisites: 'SQL & Stats.',
          nextTopic: 'Portfolio Case Studies & Interviews',
          resources: [{ label: 'Microsoft Power BI Docs', url: 'https://learn.microsoft.com/en-us/power-bi/' }],
          knowledgeCheck: {
            question: 'Which chart type is best for comparing categories with long labels?',
            options: ['Sorted horizontal bar chart', '3D pie chart', 'Scatter plot'],
            correctIndex: 0,
            explanation: 'Horizontal bar charts keep category labels readable and make length differences easy to compare.'
          }
        })
      ]
    },
    {
      id: 'da-portfolio',
      number: 6,
      title: 'Portfolio Case Studies & Interview Prep',
      shortDesc: 'End-to-end business case studies and SQL/analytics interview drills.',
      status: 'upcoming',
      estimatedTime: '2 Weeks',
      overview: 'Synthesize SQL, Python, and BI into clear, decision-oriented portfolio case studies.',
      whyItMatters: 'Hiring managers evaluate how clearly you frame business problems and quantify recommendations.',
      keyTakeaways: ['Structured "Situation → Insight → Action" framing', 'SQL whiteboard drills', 'Clean GitHub & dashboard portfolio'],
      tools: ['GitHub', 'SQL', 'Power BI'],
      prerequisites: 'Stages 1–5.',
      topics: [
        makeTopic('da-case-prep', 'Business Case Studies & SQL Drills', 'upcoming', '6 Hours', [
          { title: 'Root-Cause Metric Drops', summary: 'Diagnosing why a metric dropped (bug vs seasonality vs segment mix).' },
          { title: 'Executive Summaries', summary: 'Leading with the recommendation, backed by quantified evidence.' }
        ], {
          whatItIs: 'Structuring analytical findings for interviews and executive stakeholders.',
          whyItExists: 'Technical queries alone do not influence decisions without clear business framing.',
          explanation: 'Practice diagnosing sudden KPI changes systematically across platform, region, funnel step, and cohort.',
          industryApplication: 'Directly tested in Data Analyst product-sense interviews.',
          steps: ['Segment metric drop by platform & region.', 'Check data pipeline freshness.', 'Write a 3-sentence executive brief.'],
          codeExample: null,
          exercise: 'Diagnose a hypothetical 15% drop in checkout conversion.',
          assignment: 'Publish your capstone case study on GitHub.',
          tools: ['GitHub', 'SQL', 'Power BI'],
          prerequisites: 'Stages 1–5.',
          nextTopic: 'Explore Data Science & AI Engineer Roadmaps',
          resources: [{ label: 'LearnDepth Data Science Program', url: '/courses/data-science' }],
          knowledgeCheck: {
            question: 'What is the very first thing to verify when a dashboard KPI suddenly drops 40% overnight?',
            options: [
              'Data ingestion/tracking health and whether a logging bug occurred',
              'Change the dashboard color theme',
              'Delete historical rows'
            ],
            correctIndex: 0,
            explanation: 'Always rule out tracking or ETL pipeline failures before attributing huge sudden shifts to user behavior.'
          }
        })
      ]
    }
  ],
  skills: [
    { label: 'SQL & Window Functions', iconKey: 'database' },
    { label: 'Python & Pandas', iconKey: 'code' },
    { label: 'Power BI & Dashboards', iconKey: 'chart' },
    { label: 'Excel & Pivot Tables', iconKey: 'layers' },
    { label: 'Statistics & A/B Basics', iconKey: 'cpu' },
    { label: 'Data Storytelling', iconKey: 'message' }
  ],
  projects: [
    {
      id: 'da-proj-1',
      title: 'Project 1: Retail Sales & Margin KPI Workbook',
      difficulty: 'Beginner',
      duration: '1 Week',
      stageRef: 'Stages 1–2',
      shortDesc: 'Clean raw multi-region sales CSVs with Power Query and build dynamic Pivot KPIs.',
      problemStatement: 'Regional sales managers lack a unified view of discount impact on net margin.',
      architecture: 'Raw CSVs → Power Query Cleaning → Data Model → Pivot Dashboard.',
      dataRequirements: 'Orders, Returns, and Region lookup tables.',
      technologies: ['Excel', 'Power Query', 'Pivot Tables'],
      deliverable: 'Interactive Excel workbook.',
      requirements: ['XLOOKUP region mapping', 'Discount vs margin breakdown', 'Interactive slicers'],
      steps: ['Clean raw dates/text', 'Build lookups & pivots', 'Create summary KPI sheet'],
      testing: 'Cross-check totals against raw CSV sums.',
      deployment: 'Shareable workbook + PDF summary.',
      expectedOutput: 'Executive sales & margin workbook.'
    },
    {
      id: 'da-proj-2',
      title: 'Project 2: E-Commerce SQL Cohort & Retention Study',
      difficulty: 'Beginner–Intermediate',
      duration: '1–2 Weeks',
      stageRef: 'Stage 3',
      shortDesc: 'Write PostgreSQL CTEs and window functions to measure cohort retention and AOV.',
      problemStatement: 'Growth teams need to know which acquisition months retain customers past 90 days.',
      architecture: 'PostgreSQL Multi-Table Schema → Analytical SQL Queries (CTEs + Window Functions).',
      dataRequirements: 'Customers, Orders, OrderItems, and Products tables.',
      technologies: ['PostgreSQL', 'SQL', 'CTEs', 'Window Functions'],
      deliverable: 'Documented SQL script + findings Markdown.',
      requirements: ['Monthly cohort retention query', 'Top products per category via RANK()', 'MoM revenue growth'],
      steps: ['Load tables in Postgres', 'Write & verify SQL queries', 'Summarize key findings'],
      testing: 'Verify edge cases (cancelled orders excluded, null handling).',
      deployment: 'GitHub SQL repository.',
      expectedOutput: 'Reproducible SQL analytics case study.'
    },
    {
      id: 'da-proj-3',
      title: 'Project 3: Customer Churn EDA in Python',
      difficulty: 'Intermediate',
      duration: '2 Weeks',
      stageRef: 'Stage 4',
      shortDesc: 'Audit data quality and uncover churn drivers across tenure and billing segments.',
      problemStatement: 'Subscription churn is rising and leadership needs segmented root-cause analysis.',
      architecture: 'Raw Dataset → Pandas Audit & Cleaning → Segmented Aggregations & Plots.',
      dataRequirements: 'Customer tenure, plan tier, support tickets, and churn flag.',
      technologies: ['Python', 'Pandas', 'NumPy', 'Jupyter'],
      deliverable: 'Clean Jupyter Notebook with executive takeaways.',
      requirements: ['Null & outlier audit', 'Cohort churn comparison', '3 actionable recommendations'],
      steps: ['Audit & clean data', 'Segment by tenure & plan', 'Write concise recommendations'],
      testing: 'Assert zero duplicate customer IDs after cleaning.',
      deployment: 'GitHub notebook with rendered charts.',
      expectedOutput: 'Portfolio-ready EDA notebook.'
    },
    {
      id: 'da-proj-4',
      title: 'Project 4: Executive Revenue Power BI Dashboard (Capstone)',
      difficulty: 'Intermediate',
      duration: '2 Weeks',
      stageRef: 'Stages 5–6',
      shortDesc: 'Star-schema Power BI dashboard with DAX YoY measures and interactive drill-downs.',
      problemStatement: 'Leadership needs a single self-serve BI portal combining revenue, churn, and regional KPIs.',
      architecture: 'SQL/CSV Sources → Star Schema (FactOrders + DimDate/Customer/Product) → DAX Measures → Visuals.',
      dataRequirements: 'Normalized fact and dimension tables.',
      technologies: ['Power BI', 'DAX', 'SQL'],
      deliverable: 'PBIX dashboard + recorded walkthrough / case study.',
      requirements: ['Star schema model', 'YoY & MoM DAX measures', 'Clean executive layout'],
      steps: ['Model Star Schema', 'Write DAX KPIs', 'Design multi-page layout'],
      testing: 'Validate DAX totals against SQL ground-truth queries.',
      deployment: 'GitHub case study with screenshots & PBIX.',
      expectedOutput: 'Complete BI Analyst portfolio capstone.'
    }
  ],
  careerOutcomes: [
    'Data Analyst',
    'Business Intelligence (BI) Analyst',
    'Product & Growth Analyst',
    'Operations & MIS Analyst'
  ],
  useCases: [
    { title: 'E-Commerce & Retail', description: 'Conversion funnels, AOV, and inventory turnover.', iconKey: 'chart' },
    { title: 'Finance & Risk', description: 'Cash-flow monitoring, credit metrics, and variance analysis.', iconKey: 'shield' },
    { title: 'Marketing Analytics', description: 'Campaign ROI, CAC, and channel attribution.', iconKey: 'pen' },
    { title: 'Operations & Logistics', description: 'Tracking delivery SLAs and fulfillment bottlenecks.', iconKey: 'workflow' }
  ],
  nextSteps: {
    title: 'Next Steps',
    description: 'Build SQL, Python, and analytics skills with our structured Data Science program.',
    ctaLabel: 'Explore Data Science Program →',
    ctaHref: '/courses/data-science'
  },
  relatedSlugs: ['generative-ai', 'ai-engineer', 'python-full-stack']
};
