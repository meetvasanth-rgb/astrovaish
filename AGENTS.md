# Astrovaish development workflow

- Perform Astrovaish source edits, dependency work and tests on the Hostinger VPS through SSH connection `astrovaish-vps`, as user `astrodev`, in `/home/astrodev/astrovaish`.
- Keep the live website `astrovaish.com` and production deployments on Railway. The VPS is for development; do not move production services or change DNS as part of ordinary development.
- The development handoff branch is `codex/astrovaish-vps-handoff`. Its migration baseline is `3b2780c`; future authorized work may add commits or task branches.
- Preserve existing changes before switching branches. Historical Mac drafts are isolated on `preserve/mac-worktree-before-vps-3b2780c`; do not merge them into the current release unless requested.
- Keep production credentials and customer data in their existing systems. Do not copy production databases, private SSH keys or Codex login files into this repository.
- Use the existing Railway release workflow when the user requests a deployment. Do not serve the public production application from this development VPS.
