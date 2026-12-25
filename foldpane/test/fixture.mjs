import { launch } from 'foldpane'

launch({
  title: 'Tasks',
  onEvent: ({ id, title }) => ({
    id, title, actions: [{ label: 'Start', draft: 'Work on ' + title }],
  }),
})
