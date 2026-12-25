import { launch } from 'foldpane'

// Usage: node prompts.mjs [tool] [arguments for the tool]
launch({
  command: process.argv[2],
  title: 'Prompt library',
  items: () => [
    {
      id: 'debug', title: 'Reproduce a bug',
      details: ['Start with the smallest failing case.'],
      actions: [
        { label: 'Investigate', draft: 'Find the smallest reproduction without editing files. The symptom is ' },
        { label: 'Write a test', draft: 'Write a failing regression test for this behavior before fixing it: ' },
      ],
    },
    {
      id: 'plan', title: 'Plan a change',
      details: ['Look at the tradeoffs before writing code.'],
      actions: [
        { label: 'Compare approaches', draft: 'Compare two approaches and explain the tradeoffs for ' },
        { label: 'Estimate scope', draft: 'List affected files, likely regressions and tests needed for ' },
      ],
    },
  ],
}, process.argv.slice(3))
