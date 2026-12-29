# Contributing

## Before changing the project

- Keep the PWA dependency-free unless a build requirement is unavoidable.
- Preserve the English, ChiShona, and IsiNdebele interfaces.
- Clearly mark demo/sample data and do not present prototype behavior as live.
- Do not add real personal, police, victim, or location data to repository files.
- Use HTTPS-compatible relative paths so the app works on GitHub Pages and
  static hosting subdirectories.

## Local checks

Start a local server:

```sh
python3 -m http.server 8080
```

Check HTML and JavaScript syntax:

```sh
node --check sw.js
node --check supabase_config.example.js
```

Validate JSON:

```sh
python3 -m json.tool manifest.json >/dev/null
```

## Pull requests

Include a clear summary, testing steps, screenshots for UI changes, and
security/privacy impact for authentication, database, location, or report flows.
