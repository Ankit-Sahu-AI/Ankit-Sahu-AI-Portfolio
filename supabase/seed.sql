-- seed.sql
-- Pre-seeds ONLY Ankit Sahu's 2 real projects and default site settings.
-- Safe to re-run (idempotent via ON CONFLICT).

insert into public.projects (
  title,
  slug,
  summary,
  description,
  tech_stack,
  github_url,
  live_url,
  image_url,
  featured,
  display_order
)
values
  (
    'Auto-GitHub-Publisher',
    'auto-github-publisher',
    'A Python CLI automation tool engineered to scan local directories, auto-generate repository metadata, commits, and AI-powered READMEs, and publish multi-file projects straight to GitHub via API.',
    'Auto-GitHub-Publisher streamlines the local-to-GitHub publishing workflow for developers. Built in Python with modular CLI orchestration, it inspects project directory structures, synthesizes repository metadata and commit payloads, generates structured AI-powered README documentation, and pushes multi-file repositories directly through the GitHub REST API without manual boilerplate.',
    array['Python', 'GitHub API', 'CLI Automation', 'AI Prompting'],
    'https://github.com/AnkitSahuAI',
    null,
    null,
    true,
    1
  ),
  (
    'Modular Python CLI Assistant (main_assistant.py)',
    'modular-python-cli-assistant',
    'A multi-file modular Python command-line personal assistant orchestrated by main_assistant.py, combining dedicated News Helper and Weather/Temperature Helper modules to demonstrate clean separation of concerns and live API integration.',
    'Modular Python CLI Assistant is an extensible command-line productivity system orchestrated through main_assistant.py. Rather than putting everything in a single monolithic script, it separates responsibilities into dedicated helper modules—including a News Helper and a Weather/Temperature Helper—integrating live external REST APIs with clean input handling and maintainable module boundaries.',
    array['Python', 'Modular Architecture', 'REST APIs', 'CLI'],
    'https://github.com/AnkitSahuAI',
    null,
    null,
    true,
    2
  )
on conflict (slug) do update set
  title = excluded.title,
  summary = excluded.summary,
  description = excluded.description,
  tech_stack = excluded.tech_stack,
  github_url = excluded.github_url,
  featured = excluded.featured,
  display_order = excluded.display_order;

insert into public.site_settings (key, value)
values
  ('youtube_url', '#youtube'),
  ('youtube_label', 'Ankit''s Adventure Mode')
on conflict (key) do nothing;
