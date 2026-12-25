# Source from ~/.zshrc or ~/.bashrc after setting up PATH.
if alias codex >/dev/null 2>&1; then
  printf '%s\n' 'Unasked shell setup requires removing your existing codex alias.' >&2
  return 1
fi
if [ -n "${ZSH_VERSION:-}" ]; then
  _unasked_shell_file=${(%):-%x}
else
  _unasked_shell_file=${BASH_SOURCE[0]}
fi
_unasked_launcher="$(cd -- "$(dirname -- "$_unasked_shell_file")" && pwd -P)/interactive.mjs"
unset _unasked_shell_file

function codex {
  local _unasked_arg
  if [ -t 0 ] && [ -t 1 ] && [ -z "${TMUX:-}" ] &&
    [ -f "$_unasked_launcher" ] && command -v node >/dev/null && command -v tmux >/dev/null; then
    case ${1-} in
      ''|resume|fork)
        for _unasked_arg in "$@"; do
          case $_unasked_arg in
            --) break ;;
            -h|--help) command codex "$@"; return $? ;;
          esac
        done
        command node "$_unasked_launcher" "$@"
        return $?
        ;;
    esac
  fi
  command codex "$@"
}
