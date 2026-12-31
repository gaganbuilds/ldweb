import aiEngineerImg from '../../assets/roadmap-ai-engineer.jpg';

const makeTopic = (id, title, status, estimatedTime, subtopics, detail, optional = false) => ({
  id,
  title,
  status,
  estimatedTime,
  optional,
  subtopics,
  detail
});

export const aiEngineerRoadmap = {
  slug: 'ai-engineer',
  categoryLabel: 'Career Learning Path',
  breadcrumbLabel: 'AI Engineer',
  title: 'AI Engineer Learning Roadmap',
  seoTitle: 'AI Engineer Learning Roadmap | LearnDepth Academy',
  description:
    'Bridge Python software engineering, Machine Learning, PyTorch Deep Learning, Transformers, RAG & AI Agents, Evaluation, and production MLOps.',
  stagesCount: '7 Stages',
  projectsCount: '4 Industry Projects',
  difficulty: 'Intermediate to Advanced',
  duration: '7–9 Months',
  focusLabel: 'Industry Focused',
  heroImage: aiEngineerImg,
  heroAlt: '3D isometric AI Engineering pipeline with ML nodes, vector DB, and cloud deployment tiles',
  ctaCourseHref: '/courses/machine-learning',
  stages: [
    {
      id: 'aie-python-num',
      number: 1,
      title: 'Python Engineering & Numerical Computing',
      shortDesc: 'Modular Python, NumPy vectorization, Pandas pipelines, and testing.',
      status: 'completed',
      estimatedTime: '3 Weeks',
      overview: 'Establish production Python engineering, NumPy matrix math, and leak-free data preparation habits.',
      whyItMatters: 'AI Engineers spend most of their time on data pipelines, evaluation harnesses, and backend services.',
      keyTakeaways: ['Vectorized NumPy operations', 'Leak-free train/val/test splits', 'Unit-tested preprocessing modules'],
      tools: ['Python 3.11+', 'NumPy', 'Pandas', 'pytest'],
      prerequisites: 'Basic programming experience.',
      topics: [
        makeTopic('aie-numpy-prep', 'Vectorized Math & Data Splitting', 'completed', '6–8 Hours', [
          { title: 'NumPy Broadcasting', summary: 'Fast array/matrix math without Python loops.' },
          { title: 'Data Leakage Prevention', summary: 'Splitting before fitting scalers, encoders, or feature selectors.' }
        ], {
          whatItIs: 'Numerical computing and clean dataset partitioning for ML/AI.',
          whyItExists: 'Data leakage produces fake 99% validation accuracy that collapses in production.',
          explanation: 'Always split raw data first (stratified or time-based), then fit preprocessing transformations strictly on training folds.',
          industryApplication: 'Foundational discipline across all production ML and AI teams.',
          steps: ['Perform stratified or temporal split.', 'Fit scalers only on X_train.', 'Write pytest checks on shapes/nulls.'],
          codeExample: null,
          exercise: 'Demonstrate how scaling before train_test_split leaks test statistics.',
          assignment: 'Build a tested preprocessing module for tabular data.',
          tools: ['Python', 'NumPy', 'Pandas'],
          prerequisites: 'Python basics.',
          nextTopic: 'Applied Machine Learning & Feature Engineering',
          resources: [
            { label: 'NumPy Official Docs', url: 'https://numpy.org/doc/stable/' },
            { label: 'LearnDepth Machine Learning Course', url: '/courses/machine-learning' }
          ],
          knowledgeCheck: {
            question: 'When forecasting future sales, which split strategy should you use instead of random shuffling?',
            options: ['Time-based (chronological) split', 'Alphabetical split', 'Random oversampling before split'],
            correctIndex: 0,
            explanation: 'Random shuffling leaks future time periods into training; chronological splits mirror real forecasting.'
          }
        })
      ]
    },
    {
      id: 'aie-ml',
      number: 2,
      title: 'Applied Machine Learning',
      shortDesc: 'Scikit-learn Pipelines, Tree Ensembles, Cross-Validation & Metrics.',
      status: 'current',
      estimatedTime: '4–5 Weeks',
      overview: 'Train, tune, and benchmark regression, classification, and clustering models on real datasets.',
      whyItMatters: 'Classical ML (LightGBM/XGBoost/Scikit-learn) beats deep learning on most tabular business problems.',
      keyTakeaways: ['Scikit-learn ColumnTransformer & Pipeline', 'XGBoost / Random Forest', 'Precision, Recall, F1 & PR-AUC'],
      tools: ['Scikit-learn', 'XGBoost', 'Jupyter'],
      prerequisites: 'Stage 1.',
      topics: [
        makeTopic('aie-sklearn', 'Pipelines, Cross-Validation & Ensembles', 'current', '10 Hours', [
          { title: 'ColumnTransformer + Pipeline', summary: 'Bundling imputation, encoding, and model into one artifact.' },
          { title: 'Imbalanced Classification Metrics', summary: 'Choosing PR-AUC and F1 over misleading raw accuracy.' }
        ], {
          whatItIs: 'End-to-end supervised learning workflows in Scikit-learn.',
          whyItExists: 'Prevents training-serving skew by packaging preprocessing inside the saved model.',
          explanation: 'Combine numeric/categorical transformers with Gradient Boosting or Random Forest inside a single Pipeline and evaluate with stratified k-fold CV.',
          industryApplication: 'Powers churn prediction, credit scoring, and fraud detection.',
          steps: ['Build ColumnTransformer.', 'Run cross_val_score.', 'Inspect confusion matrix & feature importance.'],
          codeExample: null,
          exercise: 'Compare LogisticRegression vs HistGradientBoostingClassifier on an imbalanced dataset.',
          assignment: 'Complete Project 1: Predictive Churn ML Pipeline.',
          tools: ['Scikit-learn', 'Pandas'],
          prerequisites: 'Stage 1.',
          nextTopic: 'Deep Learning & PyTorch',
          resources: [{ label: 'Scikit-learn User Guide', url: 'https://scikit-learn.org/stable/user_guide.html' }],
          knowledgeCheck: {
            question: 'Why bundle preprocessing inside a Scikit-learn Pipeline?',
            options: [
              'Ensures identical transformations during cross-validation and production inference',
              'Makes CSV files larger',
              'Disables Python classes'
            ],
            correctIndex: 0,
            explanation: 'Pipelines prevent leakage in CV and eliminate training-serving skew.'
          }
        })
      ]
    },
    {
      id: 'aie-dl',
      number: 3,
      title: 'Deep Learning & PyTorch',
      shortDesc: 'Tensors, autograd, neural training loops, CNNs, and regularization.',
      status: 'upcoming',
      estimatedTime: '4–5 Weeks',
      overview: 'Understand neural network training mechanics in PyTorch: autograd, optimizers, loss curves, and regularization.',
      whyItMatters: 'PyTorch is the lingua franca of modern deep learning, vision, and LLM fine-tuning.',
      keyTakeaways: ['PyTorch Dataset & DataLoader', 'Forward/backward pass & AdamW', 'Diagnosing overfitting via loss curves'],
      tools: ['PyTorch', 'TensorBoard', 'CUDA'],
      prerequisites: 'Stages 1–2.',
      topics: [
        makeTopic('aie-pytorch', 'PyTorch Training Loops & Autograd', 'upcoming', '10 Hours', [
          { title: 'nn.Module & Autograd', summary: 'Defining layers and computing gradients automatically.' },
          { title: 'Dropout, Weight Decay & Early Stopping', summary: 'Controlling overfitting on finite datasets.' }
        ], {
          whatItIs: 'Core deep learning engineering using PyTorch.',
          whyItExists: 'Gives full control over custom architectures, losses, and fine-tuning loops.',
          explanation: 'Write clean train/eval loops (model.train() vs model.eval() + torch.no_grad()), track train/val loss, and checkpoint best weights.',
          industryApplication: 'Used in computer vision, audio, embeddings, and custom model fine-tuning.',
          steps: ['Implement a PyTorch Dataset.', 'Write train_epoch and eval_epoch functions.', 'Plot train vs val loss.'],
          codeExample: `model.eval()
with torch.no_grad():
    logits = model(batch_x)`,
          expectedResult: 'Clean evaluation pass without tracking gradients or updating BatchNorm/Dropout.',
          commonErrors: 'Forgetting optimizer.zero_grad() before loss.backward(), causing gradients to accumulate.',
          tools: ['PyTorch'],
          prerequisites: 'Stage 2.',
          nextTopic: 'NLP, Transformers & Hugging Face',
          resources: [{ label: 'PyTorch Tutorials', url: 'https://pytorch.org/tutorials/' }],
          knowledgeCheck: {
            question: 'Why call optimizer.zero_grad() each training step in PyTorch?',
            options: [
              'PyTorch accumulates gradients by default, so old gradients must be cleared each step',
              'To reset model weights to zero',
              'To delete the dataset'
            ],
            correctIndex: 0,
            explanation: 'Clearing gradients each step prevents summing gradients across unrelated batches.'
          }
        })
      ]
    },
    {
      id: 'aie-nlp-hf',
      number: 4,
      title: 'NLP, Transformers & Fine-Tuning',
      shortDesc: 'Tokenizers, Hugging Face ecosystem, transfer learning, and LoRA.',
      status: 'upcoming',
      estimatedTime: '4 Weeks',
      overview: 'Leverage pretrained Transformer encoders/decoders and fine-tune them efficiently for domain tasks.',
      whyItMatters: 'Transfer learning cuts training time and data requirements by orders of magnitude.',
      keyTakeaways: ['Hugging Face AutoTokenizer & AutoModel', 'Encoder (BERT) vs Decoder (LLM)', 'PEFT / LoRA fine-tuning'],
      tools: ['Hugging Face Transformers', 'PEFT', 'Datasets'],
      prerequisites: 'Stage 3.',
      topics: [
        makeTopic('aie-hf-transformers', 'Pretrained Transformers & PEFT/LoRA', 'upcoming', '10 Hours', [
          { title: 'Subword Tokenization & Attention Masks', summary: 'Padding/truncating batches cleanly.' },
          { title: 'Fine-Tuning with LoRA', summary: 'Adapting large models on consumer GPUs.' }
        ], {
          whatItIs: 'Applying and adapting pretrained Transformer models via Hugging Face.',
          whyItExists: 'Training Transformers from scratch is prohibitively expensive for most teams.',
          explanation: 'Load pretrained checkpoints, tokenize datasets cleanly, and fine-tune task heads or LoRA adapters.',
          industryApplication: 'Powers custom classifiers, entity extractors, and domain-adapted LLMs.',
          steps: ['Load AutoTokenizer and AutoModel.', 'Fine-tune on labeled split.', 'Evaluate F1 on held-out test set.'],
          codeExample: null,
          exercise: 'Compare zero-shot vs fine-tuned F1 on a 3-class text dataset.',
          assignment: 'Complete Project 2: Fine-Tuned Transformer Classifier.',
          tools: ['Hugging Face', 'PyTorch', 'PEFT'],
          prerequisites: 'PyTorch.',
          nextTopic: 'LLM Systems, RAG & Agentic Workflows',
          resources: [{ label: 'Hugging Face Docs', url: 'https://huggingface.co/docs' }],
          knowledgeCheck: {
            question: 'When is an encoder model (like BERT/DeBERTa) often preferred over a large generative LLM?',
            options: [
              'High-volume, low-latency text classification or NER with fixed label sets',
              'Writing long creative essays',
              'Generating images'
            ],
            correctIndex: 0,
            explanation: 'Compact encoder models classify text in milliseconds at a tiny fraction of LLM API cost.'
          }
        })
      ]
    },
    {
      id: 'aie-rag-agents',
      number: 5,
      title: 'LLM Systems, RAG & AI Agents',
      shortDesc: 'Hybrid RAG, pgvector, LangGraph agents, and structured tool calling.',
      status: 'upcoming',
      estimatedTime: '4–5 Weeks',
      overview: 'Architect grounded Retrieval-Augmented Generation and stateful agentic workflows.',
      whyItMatters: 'Modern AI Engineers combine classical ML with LLM orchestration and vector retrieval.',
      keyTakeaways: ['Hybrid BM25 + Vector search', 'Cross-encoder reranking', 'Stateful LangGraph tool loops'],
      tools: ['LangChain', 'LangGraph', 'pgvector', 'OpenAI / Gemini'],
      prerequisites: 'Stage 4.',
      topics: [
        makeTopic('aie-rag-langgraph', 'Hybrid RAG & Stateful Agents', 'upcoming', '12 Hours', [
          { title: 'Metadata-Filtered Retrieval', summary: 'Enforcing tenant/permission boundaries in vector search.' },
          { title: 'LangGraph Tool Orchestration', summary: 'Bounded multi-step reasoning with fallback paths.' }
        ], {
          whatItIs: 'Combining retrieval infrastructure with LLM reasoning and tool execution.',
          whyItExists: 'Connects foundation models to live private data and enterprise actions.',
          explanation: 'Retrieve top-k chunks with hybrid search, rerank for precision, and orchestrate multi-step tool calls via typed state graphs.',
          industryApplication: 'Core architecture of enterprise AI copilots and Forward Deployed Engineering.',
          steps: ['Index docs into pgvector.', 'Add reranker.', 'Build LangGraph tool-calling workflow.'],
          codeExample: null,
          exercise: 'Add a SQL lookup tool and a doc-search tool to a LangGraph agent.',
          assignment: 'Complete Project 3: Hybrid RAG + Agentic Copilot.',
          tools: ['LangGraph', 'pgvector', 'FastAPI'],
          prerequisites: 'Stage 4.',
          nextTopic: 'Evaluation, Safety & Optimization',
          resources: [{ label: 'LangGraph Docs', url: 'https://langchain-ai.github.io/langgraph/' }],
          knowledgeCheck: {
            question: 'Why add a reranking stage after initial vector retrieval?',
            options: [
              'Cross-encoders score query-document pairs jointly for much higher top-k relevance',
              'To delete embeddings',
              'To skip prompting'
            ],
            correctIndex: 0,
            explanation: 'Bi-encoder retrieval is fast; cross-encoder reranking refines precision on top candidates.'
          }
        })
      ]
    },
    {
      id: 'aie-eval-opt',
      number: 6,
      title: 'Evaluation, Guardrails & Optimization',
      shortDesc: 'Automated evals, latency/cost profiling, quantization, and safety.',
      status: 'upcoming',
      estimatedTime: '2–3 Weeks',
      overview: 'Benchmark accuracy, faithfulness, P95 latency, and token cost systematically.',
      whyItMatters: 'Unmeasured AI systems drift silently and blow up inference budgets.',
      keyTakeaways: ['Offline golden-set benchmarks', 'P95 latency & cost-per-query tracking', 'Prompt injection & PII guardrails'],
      tools: ['pytest', 'ONNX / Quantization', 'Structured Logging'],
      prerequisites: 'Stage 5.',
      topics: [
        makeTopic('aie-evals-perf', 'Model Evals & Latency Profiling', 'upcoming', '6 Hours', [
          { title: 'Retrieval vs Generation Evals', summary: 'Isolating search misses from reasoning errors.' },
          { title: 'Caching & Model Routing', summary: 'Routing simple tasks to fast/cheap models.' }
        ], {
          whatItIs: 'Systematic quality, safety, and performance engineering for AI systems.',
          whyItExists: 'Ensures SLA compliance and predictable unit economics.',
          explanation: 'Log every inference span, benchmark changes on golden datasets, and use semantic/exact caching for frequent queries.',
          industryApplication: 'Required for enterprise AI SLAs.',
          steps: ['Create golden eval suite.', 'Log P50/P95 latency.', 'Add input/output guardrails.'],
          codeExample: null,
          exercise: 'Profile where time is spent across embedding, DB search, and LLM generation.',
          assignment: 'Add automated evals to Project 3.',
          tools: ['pytest', 'Python'],
          prerequisites: 'Stage 5.',
          nextTopic: 'MLOps, FastAPI Serving & Deployment',
          resources: [{ label: 'OpenAI Evals Guide', url: 'https://platform.openai.com/docs/guides/evals' }],
          knowledgeCheck: {
            question: 'Why track P95 latency instead of only average latency?',
            options: [
              'Average hides slow tail requests that frustrate users',
              'P95 is always zero',
              'It disables logging'
            ],
            correctIndex: 0,
            explanation: 'Tail latency (P95/P99) reflects worst-case user experience.'
          }
        })
      ]
    },
    {
      id: 'aie-mlops',
      number: 7,
      title: 'MLOps, FastAPI Serving & Docker',
      shortDesc: 'Model serving APIs, Dockerfiles, CI/CD, and drift monitoring.',
      status: 'upcoming',
      estimatedTime: '3 Weeks',
      overview: 'Serve ML and LLM models behind FastAPI, containerize with Docker, and monitor production health.',
      whyItMatters: 'Production deployment and monitoring complete the AI Engineer skillset.',
      keyTakeaways: ['FastAPI async serving + health probes', 'Reproducible Docker containers', 'Data/model drift monitoring'],
      tools: ['FastAPI', 'Docker', 'GitHub Actions'],
      prerequisites: 'Stages 1–6.',
      topics: [
        makeTopic('aie-serving-docker', 'FastAPI Model Serving & Docker', 'upcoming', '8 Hours', [
          { title: 'Lifespan Model Loading', summary: 'Loading models once at startup rather than per request.' },
          { title: 'Docker & CI Pipelines', summary: 'Automated tests + reproducible container builds.' }
        ], {
          whatItIs: 'Serving and operating AI models reliably in production.',
          whyItExists: 'Reloading weights per request causes massive latency and OOM crashes.',
          explanation: 'Use FastAPI lifespan context managers to load models once into memory, expose /healthz, and package inside slim Docker images.',
          industryApplication: 'Standard deployment pattern for ML & FDE teams.',
          steps: ['Load model in FastAPI lifespan.', 'Add /healthz and /predict.', 'Containerize with Docker.'],
          codeExample: null,
          exercise: 'Write a FastAPI lifespan hook that loads a serialized Scikit-learn Pipeline once.',
          assignment: 'Complete Project 4: Production AI Microservice Capstone.',
          tools: ['FastAPI', 'Docker', 'GitHub Actions'],
          prerequisites: 'Stages 1–6.',
          nextTopic: 'Explore Generative AI Roadmap',
          resources: [
            { label: 'FastAPI Lifespan Docs', url: 'https://fastapi.tiangolo.com/advanced/events/' },
            { label: 'Docker Official Docs', url: 'https://docs.docker.com/' }
          ],
          knowledgeCheck: {
            question: 'Why load ML models in FastAPI’s startup lifespan instead of inside the /predict endpoint?',
            options: [
              'Avoids reloading gigabytes of weights on every HTTP request',
              'Prevents JSON parsing',
              'Disables HTTP POST'
            ],
            correctIndex: 0,
            explanation: 'Loading once at startup keeps inference fast and memory bounded.'
          }
        })
      ]
    }
  ],
  skills: [
    { label: 'Python & NumPy', iconKey: 'code' },
    { label: 'Applied ML (Scikit-learn)', iconKey: 'cpu' },
    { label: 'PyTorch & Transformers', iconKey: 'layers' },
    { label: 'RAG & LangGraph Agents', iconKey: 'bot' },
    { label: 'Vector DBs & Evals', iconKey: 'database' },
    { label: 'FastAPI & Docker MLOps', iconKey: 'workflow' }
  ],
  projects: [
    {
      id: 'aie-proj-1',
      title: 'Project 1: Predictive Churn ML Pipeline',
      difficulty: 'Intermediate',
      duration: '2 Weeks',
      stageRef: 'Stages 1–2',
      shortDesc: 'Leak-free Scikit-learn Pipeline with cross-validation, PR-AUC evaluation, and serialized artifact.',
      problemStatement: 'Tabular churn models fail when preprocessing is applied inconsistently between training and serving.',
      architecture: 'Raw CSV → Temporal/Stratified Split → ColumnTransformer + HistGradientBoosting Pipeline → Joblib Artifact.',
      dataRequirements: 'Customer usage, billing, and churn label dataset.',
      technologies: ['Python', 'Scikit-learn', 'Pandas', 'pytest'],
      deliverable: 'Reproducible training & inference package.',
      requirements: ['Leak-free Pipeline', 'Stratified CV', 'Error analysis by segment'],
      steps: ['Split data cleanly', 'Build Pipeline & tune', 'Export & test inference'],
      testing: 'pytest validating output probabilities in [0, 1].',
      deployment: 'Local CLI + serialized pipeline.',
      expectedOutput: 'Clean ML engineering repository.'
    },
    {
      id: 'aie-proj-2',
      title: 'Project 2: Fine-Tuned Transformer Classifier',
      difficulty: 'Intermediate',
      duration: '2 Weeks',
      stageRef: 'Stages 3–4',
      shortDesc: 'Fine-tune a compact Hugging Face Transformer in PyTorch for domain ticket routing.',
      problemStatement: 'Zero-shot LLM calls are too slow/costly for high-volume support ticket classification.',
      architecture: 'AutoTokenizer → Pretrained Encoder → Classification Head → F1 Benchmark.',
      dataRequirements: 'Labeled multi-class text dataset.',
      technologies: ['PyTorch', 'Hugging Face', 'Python'],
      deliverable: 'Fine-tuned model + confusion matrix report.',
      requirements: ['Train/val/test split', 'Per-class F1 report', 'Inference latency benchmark'],
      steps: ['Tokenize dataset', 'Fine-tune encoder', 'Benchmark accuracy vs latency'],
      testing: 'Evaluate held-out test F1.',
      deployment: 'Saved Hugging Face checkpoint.',
      expectedOutput: 'Fast, accurate domain NLP classifier.'
    },
    {
      id: 'aie-proj-3',
      title: 'Project 3: Hybrid RAG + Agentic Copilot',
      difficulty: 'Intermediate–Advanced',
      duration: '2–3 Weeks',
      stageRef: 'Stages 5–6',
      shortDesc: 'Combine hybrid pgvector retrieval, reranking, and LangGraph tool execution with automated evals.',
      problemStatement: 'Enterprise copilots must query both unstructured docs and structured SQL safely.',
      architecture: 'LangGraph StateGraph → Doc Retrieval Tool + SQL Tool → Grounded Synthesizer + Eval Harness.',
      dataRequirements: 'PostgreSQL + pgvector chunks and relational metrics table.',
      technologies: ['LangGraph', 'pgvector', 'FastAPI', 'pytest'],
      deliverable: 'Evaluated multi-tool AI copilot.',
      requirements: ['Hybrid retrieval', 'Bounded agent loop', '20-case eval suite'],
      steps: ['Build retrieval & SQL tools', 'Wire LangGraph state', 'Run eval benchmark'],
      testing: 'Automated retrieval & faithfulness evals.',
      deployment: 'Dockerized service.',
      expectedOutput: 'Grounded multi-tool AI assistant.'
    },
    {
      id: 'aie-proj-4',
      title: 'Project 4: Production AI Microservice (Capstone)',
      difficulty: 'Advanced',
      duration: '3 Weeks',
      stageRef: 'Stage 7',
      shortDesc: 'Dockerized FastAPI AI service with lifespan model loading, /healthz, structured logs, and CI.',
      problemStatement: 'Demonstrate end-to-end MLOps ownership from trained model to monitored container.',
      architecture: 'Client → FastAPI (Lifespan Model + Guardrails + Logging) → Docker Container + GitHub Actions.',
      dataRequirements: 'Request/prediction audit log schema.',
      technologies: ['FastAPI', 'Docker', 'GitHub Actions', 'PyTorch / Scikit-learn'],
      deliverable: 'Production-ready containerized AI service.',
      requirements: ['Lifespan model loading', 'Pydantic validation', 'CI test & build workflow'],
      steps: ['Build FastAPI service', 'Write multi-stage Dockerfile', 'Configure GitHub Actions CI'],
      testing: 'Pytest API integration tests + latency check.',
      deployment: 'Cloud container deployment.',
      expectedOutput: 'Production-grade AI Engineering capstone.'
    }
  ],
  careerOutcomes: [
    'AI Engineer',
    'Forward Deployed Engineer (FDE)',
    'Machine Learning Engineer',
    'Agentic AI Developer'
  ],
  useCases: [
    { title: 'Enterprise AI Copilots', description: 'Deploying internal knowledge & workflow agents.', iconKey: 'bot' },
    { title: 'Predictive Analytics', description: 'Forecasting demand, risk, and customer churn.', iconKey: 'chart' },
    { title: 'Document Intelligence', description: 'Extracting structured data from PDFs & invoices.', iconKey: 'pen' },
    { title: 'ML Serving Infrastructure', description: 'Building scalable inference APIs and eval pipelines.', iconKey: 'code' }
  ],
  nextSteps: {
    title: 'Next Steps',
    description: 'Advance your AI engineering skills with our hands-on Machine Learning and Generative AI programs.',
    ctaLabel: 'Explore Machine Learning Program →',
    ctaHref: '/courses/machine-learning'
  },
  relatedSlugs: ['generative-ai', 'python-full-stack', 'data-analyst']
};
