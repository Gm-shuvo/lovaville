# Terraform

`terraform/` manages Lovaville's infrastructure as code. For first-time setup, see
[`docs/terraform-runbook.md`](./terraform-runbook.md).

## Layout

```
terraform/
  stripe/        # billing config CI plans/applies (product, prices, webhooks)
    main.tf      # stripe provider + product + prices + webhooks + outputs
    github.tf    # github provider + Actions env-secret resources (writes outputs)
    variables.tf
    backend.tf   # terraform{} block: required providers + backend "s3"
  bootstrap/     # creates the S3 bucket that holds state — run once, locally
.github/workflows/
  terraform.yml                    # entry: PR preview, staging deploy, production plan
  terraform-production-apply.yml   # entry: manual production apply (the approval step)
  terraform-plan.yml               # reusable plan job (workflow_call)
  terraform-apply.yml              # reusable apply job (workflow_call)
```

## Environment mapping

| Git branch | Terraform state key         | Stripe mode | GitHub environment            |
| ---------- | ---------------------------- | ----------- | ------------------------------ |
| `main`     | `stripe/production.tfstate`  | live        | `production` (manual apply)    |
| `staging`  | `stripe/staging.tfstate`     | test        | `staging` (auto apply)         |

## Concepts

- **State** — Terraform's record of what it created (IDs, etc.), so it can diff reality
  against config. Stored in **S3** so CI and humans share one locked, versioned copy.
- **`backend.tf`** — declares required providers and that state lives in S3; kept
  separate from the resource files since it's plumbing, not a resource.
- **SSE** — S3 encrypts state at rest, which matters since state (and the short-lived saved
  plans parked under `plans/`) holds webhook secrets.

## CI flow (GitOps)

The plan/apply logic lives in two reusable (`workflow_call`) workflows —
`terraform-plan.yml` and `terraform-apply.yml`, each looping over the module list — and
two thin entry points that call them:

**`terraform.yml`** (PRs and branch pushes):

- **`preview`** — any PR touching `terraform/**`. Plans against **staging** only
  (regardless of the PR's base branch) and posts one PR comment. Plan-only.
- **`staging-deploy`** — push to `staging`. Plans and applies unattended, in one job —
  merging the PR is the approval.
- **`production-plan`** — push to `main`. Plan **only**: writes every module's plan to
  the run's step summary and saves the plan files in the **state bucket** under
  `plans/production/<commit-sha>/` (not a GitHub artifact — a saved plan holds variables
  and sensitive values in cleartext, and the bucket's SSE + IAM boundary is narrower than
  Actions read; a lifecycle rule expires them after 14 days). Nothing is applied.

**`terraform-production-apply.yml`** (`workflow_dispatch`) — the production approval.
(GitHub Environments' "Required reviewers" would be the native gate, but it's
Enterprise-only on private repos.) A human reads the plan in the step summary, then runs
this workflow from `main` (Actions → Terraform production apply → Run workflow). `resolve`
picks the saved plan straight from S3 — the newest under `plans/production/`, or an explicit
commit SHA — and reads that plan's commit out of the object key. It refuses to apply if
`terraform/**` changed between that commit and the current tip of `main` (an unrelated
docs/app merge in between is fine; a Terraform change means re-plan first), then checks out
that commit and applies the **exact saved plan files**, never re-derived ones. Terraform
adds a second guard: applying a saved plan fails if state changed since it was made. The
SHA input is optional; blank applies the latest saved plan.

Both entry workflows share `concurrency: terraform`, so plans and applies never touch
state concurrently. GitHub Environment settings (deployment branch policies) are a
one-time setup action — see the runbook.

## Adding a new module

Don't add jobs — the reusable workflows already loop over the module list, a plain
space-separated string (`bootstrap` is excluded; it's never planned/applied by CI). To
add a module:

1. Add its directory name to the `modules` input default in **both**
   `terraform-plan.yml` and `terraform-apply.yml` (the two places the list lives).
2. Add any env vars it needs (e.g. a provider API key) to the job `env:` block in those
   same two files. Unused `TF_VAR_*` values are harmless — Terraform ignores ones that
   don't match a module's declared variables.

`fmt`, `init`/`validate`/`plan`/`apply`, and the production plan/apply artifact handoff
(a flat `plans/<module>.tfplan` staging directory) already work generically — no other
changes needed.

## Modules

### Stripe (`terraform/stripe`)

Manages the Lovaville subscription **product**, its three **prices**, and the **payment**
and **identity** webhook endpoints, for both Stripe test (staging) and live (production).

**Secrets it manages** — written into the target GitHub Environment on apply, via
`github.tf`, so `deploy.yml` never needs them set by hand:

| Secret                            | Source                                   |
| ---------------------------------- | ----------------------------------------- |
| `STRIPE_PRICE_MONTHLY`             | `stripe_price.this["monthly"].id`         |
| `STRIPE_PRICE_QUARTERLY`           | `stripe_price.this["quarterly"].id`       |
| `STRIPE_PRICE_YEARLY`              | `stripe_price.this["yearly"].id`          |
| `STRIPE_WEBHOOK_SECRET`            | payment webhook signing secret            |
| `STRIPE_WEBHOOK_SECRET_IDENTITY`   | identity webhook signing secret           |

(`STRIPE_SECRET_KEY` is still set manually per environment — it's an input, not an output.)

**What it doesn't manage** — Stripe API keys and Customer/Billing Portal config stay
manual, per environment, in the Dashboard. **Stripe Identity settings** (verification
requirements, branding) can't be managed here at all: the official `stripe/stripe`
provider has no Identity resource of any kind — only the identity *webhook endpoint*
(a generic Stripe object) is manageable. This is a provider limitation, not a scoping
choice.

**Changing a price** — Stripe prices are immutable, so:

1. Add a new entry to `locals.prices` in `main.tf` (new key, new `lookup_key`).
2. Archive the old one (`active = false`) instead of removing it — `prevent_destroy`
   blocks destroying a price customers may be on.
3. The app picks up the new price via the regenerated `STRIPE_PRICE_*` secret.

### Bootstrap (`terraform/bootstrap`)

Provisions the dedicated S3 bucket that stores Terraform state for every other module
(versioning + SSE + public-access blocked, separate from the app's uploads bucket). Run
once, locally — see the runbook. Never touched by CI.
