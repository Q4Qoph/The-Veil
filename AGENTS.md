# Project working instructions

## Development journal

- Keep the development journey in the root `docs/` directory.
- For every development session that changes code, configuration, infrastructure,
  or deployment, create or update a dated journal entry in
  `docs/YYYY-MM-DD.md` using the Africa/Nairobi calendar date.
- Record the objective, completed changes, important decisions and reasons,
  verification results, deployment status, known limitations, and next steps.
- Distinguish completed work from planned work. Do not describe a deployment,
  migration, test, or release as successful without verifying it.
- Update `docs/README.md` when adding a new journal entry. Keep operational
  instructions in `DEPLOYMENT.md` current and link to them from the journal.
- Update documentation before committing work. Never put passwords, tokens,
  private keys, real KYC documents, or environment-file contents in the journal.

## Deployment context

- The stakeholder API is `https://veil-api.techover.pro` on the Contabo VPS.
- Follow [DEPLOYMENT.md](DEPLOYMENT.md) for operations and testing limitations.
- Preserve the existing Apache sites and their applications when deploying.
- This is staging: payments are simulated and test identity data must be synthetic.
- Do not enable automatic schema synchronization on an existing staging database.
