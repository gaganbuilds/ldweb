import generativeAiImg from '../../assets/roadmap-generative-ai.jpg';

const makeTopic = (id, title, status, estimatedTime, subtopics, detail, optional = false) => ({
  id,
  title,
  status,
  estimatedTime,
  optional,
  subtopics,
  detail
});

export const generativeAiRoadmap = {
  slug: 'generative-ai',
  categoryLabel: 'Career Learning Path',
  breadcrumbLabel: 'Generative AI',
  title: 'Generative AI & Agentic AI Roadmap',
  seoTitle: 'Generative AI & Agentic AI Learning Roadmap | LearnDepth Academy',
  description:
    'Master Generative AI from Python and Transformer foundations to Prompt Engineering, Vector Databases, RAG, AI Agents, Evaluation, and Production Deployment.',
  stagesCount: '8 Stages',
  projectsCount: '4 Industry Projects',
  difficulty: 'Beginner to Advanced',
  duration: '6–8 Months',
  focusLabel: 'Industry Focused',
  heroImage: generativeAiImg,
  heroAlt: '3D isometric Generative AI roadmap illustration with neural network and Python tiles',
  ctaCourseHref: '/courses/generative-ai',
  stages: [
    {
      id: 'python-ai-eng',
      number: 1,
      title: 'Python & API Engineering for AI',
      shortDesc: 'Async Python, Pydantic schemas, environment safety, and REST APIs.',
      status: 'completed',
      estimatedTime: '2–3 Weeks',
      overview:
        'Production Generative AI systems are software applications orchestrating model APIs, data loaders, and typed schemas. Master modern Python 3.11+ patterns first.',
      whyItMatters:
        'Without clean typing, async I/O, and schema validation, LLM integrations fail unpredictably in production.',
      keyTakeaways: [
        'Manage isolated environments & API secrets safely',
        'Validate non-deterministic LLM outputs with Pydantic',
        'Use async HTTP clients for concurrent model calls'
      ],
      tools: ['Python 3.11+', 'Pydantic v2', 'httpx', 'python-dotenv'],
      prerequisites: 'Basic computer literacy.',
      topics: [
        makeTopic(
          'genai-py-env',
          'Python Packaging, Typing & Secrets',
          'completed',
          '4–5 Hours',
          [
            { title: 'venv / uv & Dependency Locking', summary: 'Isolate package versions per project using venv or uv and requirements.txt.' },
            { title: 'Type Hints & Pydantic v2 Models', summary: 'Enforce strict runtime validation on JSON payloads returned by LLMs.' },
            { title: 'Environment Variables (.env)', summary: 'Keep OPENAI_API_KEY and database credentials out of source control.' }
          ],
          {
            whatItIs: 'Foundational Python project hygiene, static type hints, and runtime schema validation.',
            whyItExists: 'Prevents dependency conflicts, leaked API keys, and silent KeyError crashes in AI pipelines.',
            explanation:
              'When an LLM returns JSON, a missing key or wrong type can crash downstream services. Pydantic BaseModel classes validate and coerce types automatically while generating JSON Schemas that modern LLM APIs natively understand.',
            internalMechanics:
              'Pydantic v2 compiles validation rules in Rust (pydantic-core), checking types, nested lists, and constraints in microseconds.',
            industryApplication:
              'Every production FastAPI + LLM microservice uses Pydantic for request/response contracts and structured LLM outputs.',
            steps: [
              'Create an isolated virtual environment: python -m venv .venv and activate it.',
              'Install pydantic and python-dotenv, and add .env to .gitignore.',
              'Define typed BaseModel schemas for your expected AI responses.'
            ],
            codeExample: `from pydantic import BaseModel, Field

class TicketTriage(BaseModel):
    category: str = Field(description="billing, technical, or general")
    urgency: int = Field(ge=1, le=5)
    summary: str`,
            expectedResult: 'Invalid LLM payloads raise a clear ValidationError instead of corrupting downstream state.',
            commonErrors: 'Committing .env to Git or forgetting Field constraints on numeric ranges.',
            tools: ['Python 3.11+', 'Pydantic v2', 'python-dotenv'],
            prerequisites: 'Basic Python variables and functions.',
            nextTopic: 'Async HTTP & Streaming APIs',
            resources: [
              { label: 'Python Official Documentation', url: 'https://docs.python.org/3/' },
              { label: 'Pydantic v2 Documentation', url: 'https://docs.pydantic.dev/latest/' },
              { label: 'LearnDepth Python Course', url: '/courses/introduction-to-python-programming' }
            ],
            knowledgeCheck: {
              question: 'Why is Pydantic preferred for handling structured LLM outputs?',
              options: [
                'It validates types/constraints at runtime and exports JSON Schemas',
                'It trains Transformer weights faster',
                'It replaces HTTP requests'
              ],
              correctIndex: 0,
              explanation: 'Pydantic enforces strict schema validation and generates JSON Schemas for structured outputs.'
            }
          }
        ),
        makeTopic(
          'genai-async-http',
          'Async HTTP, Retries & Streaming',
          'completed',
          '4–5 Hours',
          [
            { title: 'asyncio & httpx.AsyncClient', summary: 'Run multiple embedding or LLM requests concurrently without blocking.' },
            { title: 'Exponential Backoff & Rate Limits', summary: 'Handle HTTP 429 rate limits and transient 503 errors cleanly.' },
            { title: 'Server-Sent Events (SSE)', summary: 'Stream tokens incrementally to the UI for sub-second perceived latency.' }
          ],
          {
            whatItIs: 'Non-blocking network patterns for calling hosted LLM and embedding endpoints reliably.',
            whyItExists: 'LLM calls take 1–10 seconds; synchronous blocking stalls servers and causes timeouts.',
            explanation:
              'Using asyncio with httpx or official async SDK clients lets a single Python service handle hundreds of concurrent AI requests while exponential backoff protects against rate limits.',
            industryApplication:
              'Powers real-time streaming chat interfaces and batch document-ingestion workers.',
            steps: [
              'Wrap API calls in async functions using httpx.AsyncClient.',
              'Add retry logic with jitter for HTTP 429 and 5xx responses.',
              'Stream chunks via FastAPI StreamingResponse.'
            ],
            codeExample: `import asyncio, httpx

async def fetch_status(url: str) -> int:
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(url)
        return resp.status_code`,
            expectedResult: 'Concurrent requests complete in the time of the slowest call rather than the sum of all calls.',
            commonErrors: 'Calling time.sleep() inside async coroutines (use await asyncio.sleep() instead).',
            tools: ['asyncio', 'httpx', 'tenacity', 'FastAPI'],
            prerequisites: 'Python functions and basic REST concepts.',
            nextTopic: 'Vectors, Embeddings & Similarity Math',
            resources: [
              { label: 'Python asyncio Docs', url: 'https://docs.python.org/3/library/asyncio.html' },
              { label: 'HTTPX Async Docs', url: 'https://www.python-httpx.org/async/' }
            ],
            knowledgeCheck: {
              question: 'What happens if you call time.sleep(5) inside an async FastAPI route?',
              options: [
                'It blocks the entire event loop for 5 seconds',
                'It automatically parallelizes across threads',
                'It speeds up token streaming'
              ],
              correctIndex: 0,
              explanation: 'time.sleep() blocks the single-threaded event loop; always use await asyncio.sleep().'
            }
          }
        )
      ]
    },
    {
      id: 'math-ml-foundations',
      number: 2,
      title: 'Math, Embeddings & ML Foundations',
      shortDesc: 'Vectors, cosine similarity, probability, and classical ML intuition.',
      status: 'completed',
      estimatedTime: '2–3 Weeks',
      overview:
        'Understand the vector geometry, probability distributions, and evaluation principles that underpin embeddings, attention, and RAG.',
      whyItMatters:
        'Understanding vector math and evaluation metrics prevents cargo-culting chunk sizes or misinterpreting model scores.',
      keyTakeaways: [
        'Compute dot products and cosine similarity with NumPy',
        'Understand token probability distributions & temperature',
        'Know when classical ML beats LLMs for tabular tasks'
      ],
      tools: ['NumPy', 'Scikit-learn', 'Jupyter Notebook'],
      prerequisites: 'Stage 1 completed.',
      topics: [
        makeTopic(
          'genai-vector-math',
          'Vectors, Dot Product & Cosine Similarity',
          'completed',
          '4 Hours',
          [
            { title: 'Dense Embeddings', summary: 'Representing semantic meaning as fixed-length float arrays (e.g., 1536-d).' },
            { title: 'Cosine Similarity vs L2 Distance', summary: 'Measuring semantic closeness independent of vector magnitude.' }
          ],
          {
            whatItIs: 'Linear algebra operations that measure semantic similarity between text embeddings.',
            whyItExists: 'Keyword search fails on synonyms ("car" vs "automobile"); vector similarity captures meaning.',
            explanation:
              'Embedding models map text into high-dimensional vector space. Cosine similarity computes the cosine of the angle between two vectors: 1.0 means identical direction (high semantic similarity), 0 means orthogonal.',
            internalMechanics:
              'cos(θ) = (A · B) / (||A|| ||B||). When vectors are L2-normalized, cosine similarity equals the dot product.',
            industryApplication:
              'Core retrieval math inside Pinecone, pgvector, FAISS, Chroma, and semantic caching.',
            steps: [
              'Represent two document vectors as NumPy arrays.',
              'Normalize vectors or compute dot product divided by norms.',
              'Sort candidate documents in descending similarity order.'
            ],
            codeExample: `import numpy as np

def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b)))`,
            expectedResult: 'Returns a float in [-1.0, 1.0] ranking semantic closeness.',
            commonErrors: 'Dividing by zero on empty/zero vectors or mixing embeddings from different models in one index.',
            tools: ['NumPy', 'Sentence-Transformers'],
            prerequisites: 'Python lists and basic NumPy.',
            nextTopic: 'Transformer Architecture & Tokenization',
            resources: [
              { label: 'NumPy Documentation', url: 'https://numpy.org/doc/stable/' },
              { label: 'Scikit-learn Metrics', url: 'https://scikit-learn.org/stable/modules/metrics.html' }
            ],
            knowledgeCheck: {
              question: 'Can you compare embeddings generated by two different embedding models in the same vector index?',
              options: [
                'No — each model defines its own incompatible vector space',
                'Yes, as long as both are floats',
                'Yes, if you sort alphabetically'
              ],
              correctIndex: 0,
              explanation: 'Different embedding models have different dimensions and learned coordinate spaces.'
            }
          }
        )
      ]
    },
    {
      id: 'transformers-llms',
      number: 3,
      title: 'Transformers & LLM Internals',
      shortDesc: 'Tokenization, Self-Attention, Context Windows, Pretraining & Inference.',
      status: 'current',
      estimatedTime: '2–3 Weeks',
      overview:
        'Look inside Large Language Models: BPE tokenization, causal self-attention, KV caching, quantization, and hosted vs open-weight trade-offs.',
      whyItMatters:
        'Knowing context limits, attention cost, and quantization lets you optimize latency, cost, and accuracy.',
      keyTakeaways: [
        'Understand BPE tokenization and token billing',
        'Explain causal self-attention and context windows',
        'Compare hosted frontier APIs vs quantized open-weight models'
      ],
      tools: ['Hugging Face Transformers', 'tiktoken', 'Ollama'],
      prerequisites: 'Stage 2 completed.',
      topics: [
        makeTopic(
          'genai-transformers',
          'Transformer Architecture & Attention',
          'current',
          '5–6 Hours',
          [
            { title: 'BPE Tokenization', summary: 'How text is split into subword IDs (~4 chars/token in English).' },
            { title: 'Query, Key, Value Self-Attention', summary: 'How decoder-only LLMs weigh prior tokens to predict the next token.' },
            { title: 'Context Window & KV Cache', summary: 'Memory/latency scaling with prompt length and how KV caching speeds decoding.' }
          ],
          {
            whatItIs: 'The neural network architecture powering GPT, Claude, Gemini, and Llama.',
            whyItExists: 'Replaced sequential RNNs by enabling parallel training over long contexts.',
            explanation:
              'Decoder-only Transformers tokenize text into subwords, add positional encodings, and pass embeddings through stacked self-attention and feed-forward layers to output a probability distribution over the vocabulary for the next token.',
            internalMechanics:
              'Attention(Q, K, V) = softmax(QK^T / sqrt(d_k)) V with a causal mask so tokens only attend to earlier tokens.',
            industryApplication:
              'Guides context-window budgeting, prompt caching design, and choosing between 8B vs 70B+ parameter models.',
            steps: [
              'Count tokens for a sample prompt using tiktoken or a Hugging Face tokenizer.',
              'Inspect how whitespace and JSON keys affect token count.',
              'Measure time-to-first-token (TTFT) vs total generation time.'
            ],
            codeExample: `# Conceptual token budgeting check
text = "Explain retrieval augmented generation concisely."
approx_tokens = len(text.split()) * 1.3`,
            expectedResult: 'Accurate token estimation before sending requests to rate-limited APIs.',
            commonErrors: 'Exceeding max context length by stuffing unchunked PDFs into a single prompt.',
            tools: ['Hugging Face', 'tiktoken'],
            prerequisites: 'Vector math basics.',
            nextTopic: 'Quantization & Open-Weight Inference',
            resources: [
              { label: 'Hugging Face LLM Course', url: 'https://huggingface.co/learn/llm-course/' },
              { label: 'OpenAI Platform Docs', url: 'https://platform.openai.com/docs' }
            ],
            knowledgeCheck: {
              question: 'What does a causal attention mask prevent during LLM text generation?',
              options: [
                'Tokens from attending to future tokens during training/generation',
                'Using GPU memory',
                'Returning JSON responses'
              ],
              correctIndex: 0,
              explanation: 'Causal masking ensures next-token prediction only conditions on past and current tokens.'
            }
          }
        ),
        makeTopic(
          'genai-quantization',
          'Open-Weight Models & Quantization',
          'upcoming',
          '4 Hours',
          [
            { title: 'FP16 vs INT8 / INT4 (AWQ, GGUF)', summary: 'Shrinking VRAM footprint by 2–4x with minimal accuracy loss.' },
            { title: 'Local & Self-Hosted Serving', summary: 'Running Llama/Mistral locally with Ollama or in production with vLLM.' }
          ],
          {
            whatItIs: 'Precision-reduction techniques and serving engines for running open-weight LLMs.',
            whyItExists: 'A 70B FP16 model needs ~140 GB VRAM; 4-bit quantization fits it on much smaller GPUs.',
            explanation:
              'Quantization maps 16-bit floating-point weights to 8-bit or 4-bit integers. Combined with continuous batching engines like vLLM, teams can self-host private models cost-effectively.',
            industryApplication:
              'Used in healthcare, defense, and privacy-sensitive enterprises that cannot send data to external APIs.',
            steps: [
              'Install Ollama locally and pull a compact instruct model.',
              'Benchmark latency and output quality vs a hosted API.',
              'Identify when vLLM + GPU hosting makes economic sense.'
            ],
            codeExample: `ollama run llama3.2`,
            expectedResult: 'Local open-weight inference running offline via REST endpoint.',
            commonErrors: 'Over-quantizing small 3B models to 2-bit, causing severe reasoning degradation.',
            tools: ['Ollama', 'vLLM', 'Hugging Face'],
            prerequisites: 'Transformer basics.',
            nextTopic: 'Prompt Engineering & Structured Outputs',
            resources: [
              { label: 'Hugging Face Quantization Docs', url: 'https://huggingface.co/docs/transformers/main_classes/quantization' }
            ],
            knowledgeCheck: {
              question: 'What is the main trade-off of 4-bit quantization?',
              options: [
                'Major VRAM savings and faster memory bandwidth at a slight precision cost',
                'Doubling VRAM requirements',
                'Removing the tokenizer'
              ],
              correctIndex: 0,
              explanation: '4-bit quantization cuts memory ~4x with only minor perplexity/accuracy impact.'
            }
          },
          true
        )
      ]
    },
    {
      id: 'prompt-engineering',
      number: 4,
      title: 'Prompt Engineering & Structured Outputs',
      shortDesc: 'Deterministic prompts, Few-Shot, Chain-of-Thought, and JSON Schemas.',
      status: 'current',
      estimatedTime: '1–2 Weeks',
      overview:
        'Design reliable, testable prompts using system instructions, few-shot examples, and strict structured outputs.',
      whyItMatters:
        'Structured outputs turn free-form text generators into reliable software components.',
      keyTakeaways: [
        'Separate system instructions from untrusted user input',
        'Use few-shot examples for format and edge-case consistency',
        'Enforce JSON Schema / Pydantic structured outputs'
      ],
      tools: ['OpenAI API', 'Gemini API', 'Pydantic'],
      prerequisites: 'Stage 1 & Stage 3.',
      topics: [
        makeTopic(
          'genai-prompt-patterns',
          'System Prompts, Few-Shot & CoT',
          'current',
          '3–4 Hours',
          [
            { title: 'Role & Boundary Constraints', summary: 'Explicit refusal rules when context is missing.' },
            { title: 'Few-Shot Conditioning', summary: '2–5 curated examples to lock tone and edge cases.' },
            { title: 'Chain-of-Thought (CoT)', summary: 'Step-by-step reasoning before final classification or math.' }
          ],
          {
            whatItIs: 'Systematic prompt design patterns that improve reliability and reasoning accuracy.',
            whyItExists: 'Vague prompts produce inconsistent prose that breaks downstream code.',
            explanation:
              'By separating system rules, retrieved context, and user input—and providing 2–3 concrete input/output examples—you dramatically lower formatting errors and hallucinations.',
            industryApplication:
              'Used in automated invoice extraction, SQL generation, and customer support routing.',
            steps: [
              'Write a clear system prompt with explicit fallback ("Return null if unknown").',
              'Add 3 diverse few-shot examples.',
              'Set temperature=0.0 for extraction/classification tasks.'
            ],
            codeExample: `SYSTEM: Extract fields from the support note. Never guess missing values.
Return JSON matching {"intent": str, "order_id": str | null}.`,
            expectedResult: 'Consistent JSON extraction across edge-case inputs.',
            commonErrors: 'Concatenating untrusted user text directly into system instructions (prompt injection risk).',
            tools: ['OpenAI API', 'Google Gemini', 'Pydantic'],
            prerequisites: 'Python & API basics.',
            nextTopic: 'Embeddings & Vector Databases',
            resources: [
              { label: 'OpenAI Prompt Engineering Guide', url: 'https://platform.openai.com/docs/guides/prompt-engineering' }
            ],
            knowledgeCheck: {
              question: 'Where should untrusted user input be placed in a chat-completion request?',
              options: [
                'In the user role message, separate from system instructions',
                'Inside the system role above all rules',
                'In the API key header'
              ],
              correctIndex: 0,
              explanation: 'Separating user input from system instructions helps preserve instruction hierarchy.'
            }
          }
        )
      ]
    },
    {
      id: 'rag-vector-dbs',
      number: 5,
      title: 'Embeddings, Vector DBs & RAG',
      shortDesc: 'Chunking, Vector Search, Hybrid Retrieval, Reranking & Citations.',
      status: 'upcoming',
      estimatedTime: '3–4 Weeks',
      overview:
        'Build production Retrieval-Augmented Generation (RAG) systems over private PDFs, databases, and documentation with verifiable citations.',
      whyItMatters:
        'RAG is the primary enterprise pattern for grounding LLMs on private, up-to-date company data without retraining.',
      keyTakeaways: [
        'Chunk documents cleanly with overlap and metadata',
        'Store & filter embeddings in pgvector / Chroma / FAISS',
        'Combine BM25 + vector hybrid search and reranking'
      ],
      tools: ['PostgreSQL + pgvector', 'Chroma', 'FAISS', 'LangChain'],
      prerequisites: 'Stages 1, 2, and 4.',
      topics: [
        makeTopic(
          'genai-chunking-indexing',
          'Document Ingestion & Chunking',
          'upcoming',
          '5 Hours',
          [
            { title: 'PDF & Markdown Parsing', summary: 'Preserving headings, tables, and page numbers during extraction.' },
            { title: 'Recursive & Semantic Chunking', summary: 'Balancing 300–800 token chunks with 10–15% overlap.' },
            { title: 'Metadata Tagging', summary: 'Attaching source URL, page number, and tenant_id for filtered search.' }
          ],
          {
            whatItIs: 'The ingestion pipeline that prepares raw documents for accurate semantic retrieval.',
            whyItExists: 'Garbage-in, garbage-out: poorly split PDFs break tables and lose section context.',
            explanation:
              'Documents are parsed into clean text, split along natural paragraph/heading boundaries with overlap, enriched with metadata (source, page, permissions), and embedded into a vector database.',
            industryApplication:
              'Powers enterprise policy search, legal contract review, and developer doc assistants.',
            steps: [
              'Extract text and page numbers from PDFs.',
              'Split into overlapping chunks preserving section titles.',
              'Upsert chunks + embeddings + metadata into your vector store.'
            ],
            codeExample: `def chunk_text(text: str, size: int = 500, overlap: int = 75) -> list[str]:
    chunks, start = [], 0
    while start < len(text):
        chunks.append(text[start:start + size])
        start += size - overlap
    return chunks`,
            expectedResult: 'Indexed document chunks ready for filtered semantic search.',
            commonErrors: 'Splitting mid-sentence without overlap or omitting access-control metadata.',
            tools: ['LangChain', 'pgvector', 'Chroma', 'FAISS'],
            prerequisites: 'Vector math & Python.',
            nextTopic: 'Hybrid Retrieval & Reranking',
            resources: [
              { label: 'LangChain RAG Docs', url: 'https://python.langchain.com/docs/tutorials/rag/' },
              { label: 'pgvector Documentation', url: 'https://github.com/pgvector/pgvector' }
            ],
            knowledgeCheck: {
              question: 'Why attach tenant_id or role metadata to vector chunks?',
              options: [
                'To enforce authorization filtering before chunks reach the LLM',
                'To increase embedding dimensions',
                'To disable SQL'
              ],
              correctIndex: 0,
              explanation: 'Metadata filtering prevents unauthorized users from retrieving private documents.'
            }
          }
        ),
        makeTopic(
          'genai-hybrid-rag',
          'Hybrid Search, Reranking & Citations',
          'upcoming',
          '5 Hours',
          [
            { title: 'Dense + BM25 Hybrid Search', summary: 'Combining semantic vectors with exact keyword matching for IDs/acronyms.' },
            { title: 'Cross-Encoder Reranking', summary: 'Re-scoring top-20 retrieved chunks to surface the top-5 most relevant.' },
            { title: 'Grounded Citations', summary: 'Instructing the LLM to cite [Source #] for every factual claim.' }
          ],
          {
            whatItIs: 'Retrieval optimizations that boost precision and make answers verifiable.',
            whyItExists: 'Pure vector search often misses exact product SKUs, error codes, or acronyms.',
            explanation:
              'Hybrid search merges BM25 lexical scores with vector similarity (e.g. via Reciprocal Rank Fusion), and a cross-encoder reranker scores query-chunk pairs jointly before passing top chunks to the LLM.',
            industryApplication:
              'Standard architecture for high-accuracy production RAG platforms.',
            steps: [
              'Retrieve top-20 candidates via vector + keyword search.',
              'Rerank down to top-5 chunks.',
              'Prompt the LLM to answer strictly from those 5 chunks with inline citations.'
            ],
            codeExample: null,
            exercise: 'Compare retrieval results on an exact error code using vector-only vs hybrid search.',
            assignment: 'Complete Project 1: Intelligent Document Q&A System with citations.',
            tools: ['pgvector', 'FAISS', 'LangChain', 'Rerankers'],
            prerequisites: 'Chunking & Vector DBs.',
            nextTopic: 'AI Agents & Tool-Calling Workflows',
            resources: [
              { label: 'PostgreSQL Full-Text Search Docs', url: 'https://www.postgresql.org/docs/current/textsearch.html' }
            ],
            knowledgeCheck: {
              question: 'Why combine BM25 keyword search with vector search?',
              options: [
                'Captures both exact identifiers/acronyms and semantic meaning',
                'Eliminates the need for an LLM',
                'Reduces database storage to zero'
              ],
              correctIndex: 0,
              explanation: 'Hybrid search pairs exact lexical matching with semantic similarity.'
            }
          }
        )
      ]
    },
    {
      id: 'ai-agents',
      number: 6,
      title: 'AI Agents & Agentic Workflows',
      shortDesc: 'Tool calling, ReAct, LangGraph state machines, and multi-agent patterns.',
      status: 'upcoming',
      estimatedTime: '3–4 Weeks',
      overview:
        'Build controlled agentic workflows where LLMs call tools, maintain state, recover from errors, and pause for human approval.',
      whyItMatters:
        'Autonomous and semi-autonomous workflows automate multi-step research, support, and operations.',
      keyTakeaways: [
        'Design safe, idempotent tool schemas',
        'Build stateful graphs with LangGraph',
        'Enforce max-step budgets & human-in-the-loop gates'
      ],
      tools: ['LangGraph', 'LangChain', 'Tool Calling', 'FastAPI'],
      prerequisites: 'Stages 4 & 5.',
      topics: [
        makeTopic(
          'genai-agent-graphs',
          'Tool Calling, ReAct & LangGraph',
          'upcoming',
          '6–8 Hours',
          [
            { title: 'ReAct (Reason + Act)', summary: 'Iterative thought → tool call → observation loop.' },
            { title: 'Stateful Workflows (LangGraph)', summary: 'Explicit nodes, conditional edges, and checkpointed state.' },
            { title: 'Human-in-the-Loop & Guardrails', summary: 'Requiring confirmation before destructive writes or emails.' }
          ],
          {
            whatItIs: 'Control architectures that let LLMs plan and execute multi-step tool workflows safely.',
            whyItExists: 'Single-shot prompts cannot query live APIs, inspect results, and adapt dynamically.',
            explanation:
              'Instead of unbounded loops, production agents use explicit state graphs (like LangGraph) with typed state, tool-call validation, step caps, and human-approval interrupts for high-stakes actions.',
            industryApplication:
              'Powers automated research analysts, support escalation agents, and DevOps triage bots.',
            steps: [
              'Define typed AgentState and read-only vs write tools.',
              'Wire model node → tool-execution node → conditional routing.',
              'Add recursion_limit and human approval before external writes.'
            ],
            codeExample: null,
            exercise: 'Design two read-only tools and one gated write tool for a research agent.',
            assignment: 'Complete Project 3: Multi-Agent Business Automation System.',
            tools: ['LangGraph', 'LangChain', 'Python'],
            prerequisites: 'Function calling & RAG.',
            nextTopic: 'Evaluation, Guardrails & AI Safety',
            resources: [
              { label: 'LangGraph Documentation', url: 'https://langchain-ai.github.io/langgraph/' }
            ],
            knowledgeCheck: {
              question: 'Why should write/delete tools in an AI agent require human-in-the-loop approval?',
              options: [
                'Prevents irreversible side effects from model misinterpretation or prompt injection',
                'Makes the model generate longer text',
                'Disables JSON schemas'
              ],
              correctIndex: 0,
              explanation: 'Human approval gates protect production systems from unintended destructive actions.'
            }
          }
        )
      ]
    },
    {
      id: 'eval-safety',
      number: 7,
      title: 'Model Evaluation & AI Safety',
      shortDesc: 'RAGAS-style evals, faithfulness, latency/cost tracking, and red-teaming.',
      status: 'upcoming',
      estimatedTime: '2 Weeks',
      overview:
        'Measure retrieval precision, answer faithfulness, and safety guardrails systematically before and after deployment.',
      whyItMatters:
        'You cannot improve or safely ship AI features without automated evaluation benchmarks.',
      keyTakeaways: [
        'Measure retrieval recall@k & answer faithfulness',
        'Detect prompt injection & PII leaks',
        'Run golden-dataset regression tests in CI'
      ],
      tools: ['Pytest', 'LLM-as-a-Judge', 'Logging'],
      prerequisites: 'Stages 5 & 6.',
      topics: [
        makeTopic(
          'genai-evals',
          'Automated RAG & Agent Evals',
          'upcoming',
          '5 Hours',
          [
            { title: 'Retrieval Metrics (Precision@k, Recall@k)', summary: 'Verify the right chunks are actually retrieved.' },
            { title: 'Generation Metrics (Faithfulness, Relevance)', summary: 'Ensure answers stay grounded in retrieved context.' }
          ],
          {
            whatItIs: 'Quantitative testing pipelines for non-deterministic AI applications.',
            whyItExists: 'Manual "vibe checking" misses regressions when prompts, chunkers, or models change.',
            explanation:
              'Maintain a curated golden dataset of questions, expected source IDs, and reference answers. Evaluate both retrieval hit rate and LLM-as-a-judge faithfulness on every major change.',
            industryApplication:
              'Required in enterprise AI teams for continuous quality assurance.',
            steps: [
              'Curate 25+ realistic user queries with expected source documents.',
              'Measure retrieval recall@5 separately from answer generation.',
              'Fail CI builds if faithfulness drops below threshold.'
            ],
            codeExample: null,
            exercise: 'Separate a RAG failure into either a retrieval miss or a generation hallucination.',
            assignment: 'Add a 15-question eval script to your RAG project.',
            tools: ['Pytest', 'Python'],
            prerequisites: 'RAG pipelines.',
            nextTopic: 'Production Deployment & Observability',
            resources: [
              { label: 'OpenAI Evals Guide', url: 'https://platform.openai.com/docs/guides/evals' }
            ],
            knowledgeCheck: {
              question: 'Why evaluate RAG retrieval separately from LLM generation?',
              options: [
                'To know whether wrong answers stem from missing context or LLM reasoning errors',
                'To remove vector databases',
                'To skip testing'
              ],
              correctIndex: 0,
              explanation: 'Isolating retrieval vs generation pinpoints whether to fix chunking/search or prompting.'
            }
          }
        )
      ]
    },
    {
      id: 'prod-deployment',
      number: 8,
      title: 'Production Deployment & Capstone',
      shortDesc: 'FastAPI services, Docker, caching, observability, and Capstone launch.',
      status: 'upcoming',
      estimatedTime: '2–3 Weeks',
      overview:
        'Package your AI platform with FastAPI, Docker, Redis semantic/rate-limit caching, structured tracing, and cloud deployment.',
      whyItMatters:
        'End-to-end production ownership turns you into a hireable Generative AI Engineer.',
      keyTakeaways: [
        'Serve streaming AI endpoints with FastAPI',
        'Containerize services with Docker',
        'Track token cost, latency & trace spans'
      ],
      tools: ['FastAPI', 'Docker', 'PostgreSQL', 'GitHub Actions'],
      prerequisites: 'Stages 1–7.',
      topics: [
        makeTopic(
          'genai-prod-ops',
          'FastAPI, Docker & Observability',
          'upcoming',
          '6 Hours',
          [
            { title: 'Production FastAPI + Health Checks', summary: 'Graceful timeouts, /healthz probes, and structured logs.' },
            { title: 'Docker & Secret Injection', summary: 'Multi-stage slim Docker builds with runtime env vars.' }
          ],
          {
            whatItIs: 'Production engineering practices for deploying scalable Generative AI services.',
            whyItExists: 'Notebooks cannot serve concurrent users with auth, rate limiting, and uptime guarantees.',
            explanation:
              'Wrap your RAG/agent logic in FastAPI, log request_id, latency, and token counts per call, containerize with Docker, and deploy behind HTTPS.',
            industryApplication:
              'Standard deployment blueprint for AI SaaS startups and enterprise AI teams.',
            steps: [
              'Add /healthz and structured JSON logging to FastAPI.',
              'Write a multi-stage Dockerfile running as non-root user.',
              'Deploy and verify end-to-end streaming and citations.'
            ],
            codeExample: `FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]`,
            expectedResult: 'Reproducible containerized AI API ready for cloud hosting.',
            commonErrors: 'Running uvicorn --reload in production or hardcoding secrets in Dockerfile ENV.',
            tools: ['FastAPI', 'Docker', 'Uvicorn'],
            prerequisites: 'Stages 1–7.',
            nextTopic: 'Build Project 4: Production RAG Platform',
            resources: [
              { label: 'FastAPI Official Docs', url: 'https://fastapi.tiangolo.com/' },
              { label: 'Docker Official Docs', url: 'https://docs.docker.com/' }
            ],
            knowledgeCheck: {
              question: 'Why use --no-cache-dir when installing Python packages inside a Dockerfile?',
              options: [
                'Keeps the final Docker image smaller by not storing pip cache',
                'Disables Python imports',
                'Installs Java'
              ],
              correctIndex: 0,
              explanation: 'Skipping pip cache reduces container image size and speeds up pulls.'
            }
          }
        )
      ]
    }
  ],
  skills: [
    { label: 'Python & Async APIs', iconKey: 'code' },
    { label: 'Prompt Engineering', iconKey: 'message' },
    { label: 'LLM Architecture', iconKey: 'cpu' },
    { label: 'RAG & Vector DBs', iconKey: 'database' },
    { label: 'AI Agents (LangGraph)', iconKey: 'bot' },
    { label: 'Evals & Docker Deploy', iconKey: 'workflow' }
  ],
  projects: [
    {
      id: 'genai-proj-1',
      title: 'Project 1: Intelligent Document Q&A System',
      difficulty: 'Beginner–Intermediate',
      duration: '1–2 Weeks',
      stageRef: 'Stages 1–5',
      shortDesc: 'Upload PDFs/Markdown, index embeddings with metadata, and answer questions with verified page citations.',
      problemStatement: 'Teams waste hours searching scattered PDFs and policy docs where keyword search misses synonyms.',
      architecture: 'React/Streamlit UI → FastAPI Ingestion & Query API → Recursive Chunker → Embedding Model → pgvector/Chroma → Grounded LLM.',
      dataRequirements: 'Chunks table storing text, embedding vector(1536), source_name, and page_number metadata.',
      technologies: ['Python', 'FastAPI', 'pgvector / Chroma', 'LLM API'],
      deliverable: 'Working RAG app returning cited answers and refusing unsupported queries.',
      requirements: ['PDF parsing with page numbers', 'Overlapping chunking', 'Inline [Source, p.X] citations'],
      steps: ['Build PDF parser & chunker', 'Index embeddings in vector DB', 'Implement retrieval + cited prompt'],
      testing: 'Test 10 in-domain questions and 3 out-of-domain questions to verify refusal behavior.',
      deployment: 'Run locally via Docker Compose or deploy FastAPI + UI.',
      expectedOutput: 'Accurate document Q&A system with verifiable source snippets.'
    },
    {
      id: 'genai-proj-2',
      title: 'Project 2: AI Research & Citation Assistant',
      difficulty: 'Intermediate',
      duration: '2 Weeks',
      stageRef: 'Stages 4–6',
      shortDesc: 'Decompose a research topic into sub-queries, gather sources, and synthesize a structured brief.',
      problemStatement: 'Manual technical research requires reading dozens of sources and synthesizing structured comparisons.',
      architecture: 'Query Planner → Parallel Async Search/Retrieval → Pydantic Structured Synthesizer → Markdown Report.',
      dataRequirements: 'In-memory or SQLite session store tracking sub-questions, fetched snippets, and citations.',
      technologies: ['Python', 'asyncio', 'Pydantic', 'LLM API'],
      deliverable: 'Structured research brief generator with source links.',
      requirements: ['Sub-query decomposition', 'Parallel async fetching', 'Typed Pydantic report schema'],
      steps: ['Implement query planner prompt', 'Fetch & deduplicate sources asynchronously', 'Synthesize cited Markdown brief'],
      testing: 'Verify zero fabricated URLs and valid JSON/Markdown output across 5 topics.',
      deployment: 'CLI + FastAPI endpoint.',
      expectedOutput: 'Structured research report citing only retrieved sources.'
    },
    {
      id: 'genai-proj-3',
      title: 'Project 3: Multi-Agent Business Automation System',
      difficulty: 'Intermediate–Advanced',
      duration: '2–3 Weeks',
      stageRef: 'Stage 6',
      shortDesc: 'Orchestrate specialized Researcher, Validator, and Reporter agents in LangGraph with human approval.',
      problemStatement: 'Single-prompt automation fails on multi-step business workflows requiring validation before action.',
      architecture: 'LangGraph StateGraph (Planner → Researcher Tool Node → Validator Node → Human Approval Gate → Output).',
      dataRequirements: 'Checkpointed graph state persisting intermediate tool outputs and approval status.',
      technologies: ['LangGraph', 'LangChain', 'FastAPI', 'Pydantic'],
      deliverable: 'Stateful multi-agent workflow with step limits and human-in-the-loop gate.',
      requirements: ['At least 2 custom tools', 'Validation loop on missing fields', 'Max-iteration guard'],
      steps: ['Define typed AgentState', 'Implement tool & validator nodes', 'Add approval interrupt & logging'],
      testing: 'Unit test tool schemas and run 10 end-to-end workflow scenarios.',
      deployment: 'Dockerized FastAPI service.',
      expectedOutput: 'Auditable multi-agent workflow generating validated business reports.'
    },
    {
      id: 'genai-proj-4',
      title: 'Project 4: Production-Ready RAG Platform (Capstone)',
      difficulty: 'Advanced',
      duration: '3 Weeks',
      stageRef: 'Stages 5–8',
      shortDesc: 'Full-stack RAG platform with user auth, hybrid search, automated evals, and Docker deployment.',
      problemStatement: 'Prototypes fail in production without multi-tenant isolation, retrieval evals, and observability.',
      architecture: 'React UI → FastAPI (JWT Auth, Rate Limit) → Hybrid Search (BM25 + pgvector) → Reranker → Streaming LLM + Eval Suite.',
      dataRequirements: 'PostgreSQL tables for users, documents, chunks (pgvector), and query_logs (latency, tokens).',
      technologies: ['FastAPI', 'PostgreSQL + pgvector', 'React', 'Docker'],
      deliverable: 'Containerized full-stack RAG platform with automated evaluation report.',
      requirements: ['JWT auth & tenant-filtered retrieval', 'Hybrid search + citations', '25-case automated eval suite'],
      steps: ['Build auth & document upload API', 'Implement hybrid retrieval & streaming', 'Run eval benchmark & Dockerize'],
      testing: 'Automated Pytest API tests + 25-question retrieval/faithfulness eval.',
      deployment: 'Docker Compose (API + Postgres/pgvector + UI) with /healthz.',
      expectedOutput: 'Production-grade Generative AI Capstone repository.'
    }
  ],
  careerOutcomes: [
    'Generative AI Engineer',
    'AI Application Developer',
    'LLM & RAG Engineer',
    'Agentic AI Developer',
    'Forward Deployed Engineer (AI)'
  ],
  useCases: [
    { title: 'Enterprise Knowledge Search', description: 'RAG assistants indexing internal wikis, SOPs, and engineering docs.', iconKey: 'database' },
    { title: 'Healthcare & Research', description: 'Structured clinical literature extraction and research synthesis.', iconKey: 'heart' },
    { title: 'Finance & Compliance', description: 'Automated filing analysis, anomaly summaries, and audit trails.', iconKey: 'chart' },
    { title: 'Software Engineering', description: 'Codebase Q&A, PR review assistants, and test generation.', iconKey: 'code' },
    { title: 'Customer Support', description: 'Grounded helpdesk agents resolving queries with cited articles.', iconKey: 'message' },
    { title: 'Business Automation', description: 'Multi-agent pipelines triaging inbound leads and generating briefs.', iconKey: 'workflow' }
  ],
  nextSteps: {
    title: 'Next Steps',
    description: 'Start building hands-on LLM, RAG, and Agentic AI projects with our guided program.',
    ctaLabel: 'Explore Generative AI Course →',
    ctaHref: '/courses/generative-ai'
  },
  relatedSlugs: ['ai-engineer', 'python-full-stack', 'data-analyst']
};
