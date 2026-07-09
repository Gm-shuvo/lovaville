# Terraform plumbing: which providers are required, and WHERE state is stored.
# Kept separate from main.tf (the Stripe resources) because this is Terraform's
# own configuration, not a Stripe object.

terraform {
  required_version = ">= 1.10.0"

  required_providers {
    stripe = {
      source = "stripe/stripe"
      # Official Stripe provider. Verify/adjust this pin on the first
      # `terraform init` against the registry (https://registry.terraform.io/providers/stripe/stripe).
      version = "~> 0.1.3"
    }
    github = {
      source = "integrations/github"
      # Writes the resulting price IDs / webhook secrets into GitHub Actions
      # environment secrets (see github.tf). Verify/adjust this pin on first init.
      version = "~> 6.0"
    }
  }

  # State lives in S3 so CI and humans share one locked, versioned, encrypted
  # copy. Partial config: bucket / key / region are supplied at init time by CI
  # (or by you locally) via -backend-config, so the same code serves every
  # environment with a distinct state key. Native S3 locking (use_lockfile)
  # means no DynamoDB table is needed.
  #
  #   terraform init \
  #     -backend-config="bucket=<tfstate-bucket>" \
  #     -backend-config="key=stripe/production.tfstate" \
  #     -backend-config="region=<region>"
  backend "s3" {
    encrypt      = true
    use_lockfile = true
  }
}
