#!/bin/bash

# Sets ANALYTICS_USER_AGENT, the User-Agent of every request of this skill:
#   nanostream-analytics-skill/<version>   (version from SKILL.md, "unknown" without it)
# Sourced by env.sh; not run directly. A wrapper can set ANALYTICS_UA_SUFFIX to add " (<suffix>)".

_UA_VERSION="$(sed -n 's/^[[:space:]]*version:[[:space:]]*//p' "$(dirname "${BASH_SOURCE[0]}")/../SKILL.md" 2>/dev/null | head -1 | tr -cd 'A-Za-z0-9._-')"
_UA_SUFFIX="$(printf '%s' "${ANALYTICS_UA_SUFFIX:-}" | tr -cd 'A-Za-z0-9._-')"
ANALYTICS_USER_AGENT="nanostream-analytics-skill/${_UA_VERSION:-unknown}${_UA_SUFFIX:+ (${_UA_SUFFIX})}"
export ANALYTICS_USER_AGENT
unset _UA_VERSION _UA_SUFFIX
