# Closes the loop: write the Stripe resources' generated IDs and signing secrets
# straight into the GitHub Actions environment secrets that deploy.yml injects
# into the app — no manual copy. Kept separate from main.tf because writing to
# GitHub is a distinct concern from defining the Stripe resources.
#
# Requires a token (var.github_token) with permission to write Actions secrets;
# the default workflow GITHUB_TOKEN cannot manage secrets, so CI supplies a
# dedicated TF_GITHUB_TOKEN.

provider "github" {
  owner = var.github_owner
  token = var.github_token
}

locals {
  # secret name (consumed by deploy.yml / the app) -> value produced by Terraform
  managed_secrets = {
    STRIPE_PRICE_MONTHLY           = stripe_price.this["monthly"].id
    STRIPE_PRICE_QUARTERLY         = stripe_price.this["quarterly"].id
    STRIPE_PRICE_YEARLY            = stripe_price.this["yearly"].id
    STRIPE_WEBHOOK_SECRET          = stripe_webhook_endpoint.payment.secret
    STRIPE_WEBHOOK_SECRET_IDENTITY = stripe_webhook_endpoint.identity.secret
  }
}

resource "github_actions_environment_secret" "stripe" {
  for_each = local.managed_secrets

  repository  = var.github_repository
  environment = var.github_environment
  secret_name = each.key
  value       = each.value
}
