# Security policy

## What there is to attack

Network Academy is a static website: HTML, JavaScript and CSS served by GitHub Pages. There is no server of ours, no accounts, no database and no analytics. Learners' progress is stored only in their own browser (`localStorage`) and leaves it only when they export it to a file themselves.

Problems worth reporting include, for example:

- a way to run script in someone else's browser through the site (cross-site scripting), for instance through an imported progress file or a crafted link;
- a dependency with a known vulnerability that affects the built site;
- secrets or personal data committed to the repository;
- a weakness in the GitHub Actions workflows (for example, one that lets a pull request from a fork publish to the site).

## Supported versions

Only the live site and the `main` branch are supported. Fixes are released by merging to `main`, which redeploys the site.

## Reporting a vulnerability

Please **don't open a public issue**. Report it privately on GitHub: the repository's **Security** tab → **Report a vulnerability**. Include what you found, how to reproduce it, and what an attacker could do with it.

You can expect an acknowledgement within a week. This is a one-person, free project, so there's no bug bounty, but reporters are credited in the changelog and the advisory unless they'd rather not be.

## Not a vulnerability

- The intentionally "insecure" network configurations in lessons, simulations, labs and the casebook. They are teaching material, and all their addresses are documentation or private ranges.
- Clearing browser data losing progress. That's how browser storage works; the app asks you to export a backup.
