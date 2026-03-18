import type { DetectionPattern } from '../core/types.js';

export interface FrameworkPatterns {
  framework: string;
  displayName: string;
  patterns: DetectionPattern[];
}

export function getFrameworkPatterns(): FrameworkPatterns[] {
  return [
    {
      framework: 'langchain',
      displayName: 'LangChain',
      patterns: [
        { type: 'file', pattern: 'requirements.txt', contentPattern: 'langchain', description: 'LangChain in Python requirements' },
        { type: 'file', pattern: 'pyproject.toml', contentPattern: 'langchain', description: 'LangChain in pyproject.toml' },
        { type: 'file', pattern: 'Pipfile', contentPattern: 'langchain', description: 'LangChain in Pipfile' },
        { type: 'glob', pattern: '**/chains/**', description: 'LangChain chains directory' },
      ],
    },
    {
      framework: 'crewai',
      displayName: 'CrewAI',
      patterns: [
        { type: 'file', pattern: 'requirements.txt', contentPattern: 'crewai', description: 'CrewAI in Python requirements' },
        { type: 'file', pattern: 'pyproject.toml', contentPattern: 'crewai', description: 'CrewAI in pyproject.toml' },
        { type: 'glob', pattern: '**/crew*.py', description: 'CrewAI crew definition files' },
      ],
    },
    {
      framework: 'autogen',
      displayName: 'AutoGen',
      patterns: [
        { type: 'file', pattern: 'requirements.txt', contentPattern: '(autogen|pyautogen)', description: 'AutoGen in Python requirements' },
        { type: 'file', pattern: 'pyproject.toml', contentPattern: '(autogen|pyautogen)', description: 'AutoGen in pyproject.toml' },
        { type: 'glob', pattern: '**/autogen_*.py', description: 'AutoGen agent files' },
      ],
    },
    {
      framework: 'openai-assistants',
      displayName: 'OpenAI Assistants',
      patterns: [
        { type: 'file', pattern: 'package.json', contentPattern: '"openai"', description: 'OpenAI SDK in package.json' },
        { type: 'glob', pattern: '**/assistant*.{ts,js,py}', description: 'OpenAI Assistant definition files' },
      ],
    },
    {
      framework: 'semantic-kernel',
      displayName: 'Semantic Kernel',
      patterns: [
        { type: 'file', pattern: 'package.json', contentPattern: 'semantic-kernel', description: 'Semantic Kernel in package.json' },
        { type: 'file', pattern: 'pyproject.toml', contentPattern: 'semantic-kernel', description: 'Semantic Kernel in pyproject.toml' },
        { type: 'glob', pattern: '**/kernel*.{ts,js,py}', description: 'Semantic Kernel files' },
      ],
    },
    {
      framework: 'haystack',
      displayName: 'Haystack',
      patterns: [
        { type: 'file', pattern: 'requirements.txt', contentPattern: 'haystack', description: 'Haystack in requirements' },
        { type: 'file', pattern: 'pyproject.toml', contentPattern: 'haystack', description: 'Haystack in pyproject.toml' },
        { type: 'glob', pattern: '**/pipeline*.{py,yaml,yml}', description: 'Haystack pipeline definitions' },
      ],
    },
    {
      framework: 'llamaindex',
      displayName: 'LlamaIndex',
      patterns: [
        { type: 'file', pattern: 'requirements.txt', contentPattern: 'llama.index', description: 'LlamaIndex in requirements' },
        { type: 'file', pattern: 'pyproject.toml', contentPattern: 'llama.index', description: 'LlamaIndex in pyproject.toml' },
        { type: 'file', pattern: 'package.json', contentPattern: 'llamaindex', description: 'LlamaIndex in package.json' },
      ],
    },
    {
      framework: 'dspy',
      displayName: 'DSPy',
      patterns: [
        { type: 'file', pattern: 'requirements.txt', contentPattern: 'dspy', description: 'DSPy in requirements' },
        { type: 'file', pattern: 'pyproject.toml', contentPattern: 'dspy', description: 'DSPy in pyproject.toml' },
      ],
    },
  ];
}
