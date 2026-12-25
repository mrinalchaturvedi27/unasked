import { execFileSync } from 'node:child_process'
import { launch } from 'foldpane'

function changes() {
  let files
  try {
    files = execFileSync('git', [
      '--no-optional-locks', 'diff', '--no-ext-diff', '--no-textconv', '--relative',
      '--name-only', '-z', 'HEAD', '--',
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    return []
  }
  return files.split('\0').filter(file => file && JSON.stringify(file).length <= 480).slice(0, 100).map((file, i) => {
    const path = JSON.stringify(file)
    return {
      id: String(i), title: path,
      details: ['Tracked changes since HEAD. Select a review or mark the file reviewed.'],
      actions: [
        { label: 'Review diff', draft: 'Review the diff against HEAD for the path ' + path + '. Report concrete bugs only.' },
        { label: 'Check coverage', draft: 'Identify missing regression tests for the changes to ' + path + '.' },
        { label: 'Mark reviewed', dismiss: true },
      ],
    }
  })
}

// Usage: node review.mjs [tool] [arguments for the tool]
launch({
  command: process.argv[2],
  title: 'Git review',
  empty: 'No tracked changes available',
  items: changes,
}, process.argv.slice(3))
