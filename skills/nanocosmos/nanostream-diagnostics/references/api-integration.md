---
id: api-integration
audience: customer
category: api
triggers:
  - "401"
  - "403"
  - authentication error
  - rate limit
  - invalid API key
  - API not working
  - integration error
  - forbidden
  - unauthorized
severity_default: MEDIUM
---

## API / Integration Issues

### When to Use
A customer gets authentication errors, unexpected API responses, or suspects rate limiting when using the bintu API.

### Steps
1. Verify the API key is valid and has the correct permissions (Dashboard > Organisation > Overview, section API Access, row type Api Key)
2. Check the bintu API documentation: https://api.nanostream.cloud/docs/bintu/
3. Review request format, headers, and parameters
4. The bintu API has **no rate limits** — rate limiting is never the cause; read the status code and the response body instead
5. Confirm the correct API endpoint is being used

### Customer Response Guidance
- Point to bintu API docs for authentication reference
- Remind customer that API keys should never be exposed in client-side code
- For 422 errors: check that request payload matches schema

### Contact nanocosmos support when
- Valid API key is consistently rejected (possible platform auth issue)
