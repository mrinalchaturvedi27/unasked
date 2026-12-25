"""Write .claude-plugin/types/, which the type check needs.

Claude Code writes these files itself, but only when an interactive session loads
the plugin. This opens one with an empty profile, waits for the files and closes it.
No login is needed and no request is made to the model.
"""
import json, os, pty, select, signal, sys, tempfile, time

root = os.getcwd()
wanted = os.path.join(root, '.claude-plugin/types/tsconfig.json')
profile = tempfile.mkdtemp()
key = 'not-a-real-key-00000000000000000000'  # skips the login screen; never used
with open(os.path.join(profile, '.claude.json'), 'w') as f:
    json.dump({
        'hasCompletedOnboarding': True,
        'theme': 'dark',
        'customApiKeyResponses': {'approved': [key[-20:]], 'rejected': []},
        'projects': {root: {'hasTrustDialogAccepted': True}},
    }, f)

pid, fd = pty.fork()
if pid == 0:
    os.environ.update(CLAUDE_CONFIG_DIR=profile, ANTHROPIC_API_KEY=key, TERM='xterm-256color')
    os.execvp('claude', ['claude', '--plugin-dir', root])

seen = b''
deadline = time.time() + 40
while time.time() < deadline and not os.path.exists(wanted):
    if select.select([fd], [], [], 0.2)[0]:
        try:
            seen += os.read(fd, 65536)
        except OSError:
            break
time.sleep(0.5)
try:
    os.kill(pid, signal.SIGKILL)
except ProcessLookupError:
    pass
if not os.path.exists(wanted):
    sys.exit('Claude Code did not write the types. Its screen said:\n' + seen.decode('utf-8', 'replace')[-2000:])
