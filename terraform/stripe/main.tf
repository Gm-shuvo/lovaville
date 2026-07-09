# Stripe billing configuration as code: the subscription product, its recurring
# prices, and the two webhook endpoints the app relies on.
#
# The API key is read from the STRIPE_API_KEY environment variable (set by CI per
# environment to that environment's STRIPE_SECRET_KEY). Never hardcode it here —
# the key is what selects sandbox vs live, keeping this code environment-agnostic.
provider "stripe" {}

locals {
  # Price catalog. Amounts are in the currency's smallest unit (cents), matching
  # the values shown in the app (front/src/types/subscription.types.ts):
  #   monthly €9.99, quarterly €26.99, yearly €100.00.
  # These MUST match the amounts of the prices already in Stripe, otherwise the
  # first `terraform plan` (after import) will show drift. Stripe prices are
  # immutable — to change pricing, add a NEW entry and archive the old one
  # (see the runbook / README), never edit an amount in place.
  currency = "eur"

  prices = {
    monthly = {
      unit_amount    = 999
      interval       = "month"
      interval_count = 1
      lookup_key     = "monthly"
      nickname       = "Monthly"
    }
    quarterly = {
      unit_amount    = 2699
      interval       = "month"
      interval_count = 3
      lookup_key     = "quarterly"
      nickname       = "Quarterly"
    }
    yearly = {
      unit_amount    = 10000
      interval       = "year"
      interval_count = 1
      lookup_key     = "yearly"
      nickname       = "Yearly"
    }
  }
}

resource "stripe_product" "subscription" {
  # name/description are customer-facing. They must match the existing Stripe
  # product so the post-import plan is a no-op — verify at import and adjust if
  # the live object differs.
  name        = "Lovaville Plus"
  description = "Lovaville subscription"
  active      = true
}

resource "stripe_price" "this" {
  for_each = local.prices

  product     = stripe_product.subscription.id
  currency    = local.currency
  unit_amount = each.value.unit_amount
  lookup_key  = each.value.lookup_key
  nickname    = each.value.nickname
  active      = true

  recurring {
    interval       = each.value.interval
    interval_count = each.value.interval_count
    usage_type     = "licensed"
  }

  # A live price customers are subscribed to must never be destroyed. To change
  # pricing, add a new catalog entry (new resource instance) and set the old
  # one's `active = false` to archive it.
  lifecycle {
    prevent_destroy = true
    # The stripe/stripe provider doesn't populate `recurring` on import, so
    # Terraform would otherwise see drift and plan a replacement on every
    # import. Safe to ignore permanently: Stripe prices are immutable, so
    # recurring fields can never change after creation anyway.
    ignore_changes = [recurring]
  }
}

# Payment/subscription webhook -> api-gateway `/payment/webhook`
# (public URL is /api/payment/webhook; nginx strips the /api prefix).
# Events mirror the switch in apps/user-service/src/payment/payment.service.ts.
resource "stripe_webhook_endpoint" "payment" {
  url         = "${var.app_base_url}/api/payment/webhook"
  description = "Lovaville — payment/subscription events"

  enabled_events = [
    "checkout.session.completed",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "invoice.payment_failed",
  ]

}

# Stripe Identity webhook -> api-gateway `/webhooks/stripe/identity`
# (public URL is /api/webhooks/stripe/identity).
resource "stripe_webhook_endpoint" "identity" {
  url         = "${var.app_base_url}/api/webhooks/stripe/identity"
  description = "Lovaville — Stripe Identity verification events"

  enabled_events = [
    "identity.verification_session.verified",
    "identity.verification_session.processing",
    "identity.verification_session.requires_input",
    "identity.verification_session.canceled",
  ]
}

# ---------------------------------------------------------------------------
# Outputs — feed these into the environment's GitHub secrets after apply.
# See docs/stripe-terraform.md for the mapping.
# ---------------------------------------------------------------------------

output "price_ids" {
  description = "Map of plan -> Stripe price ID. Copy into STRIPE_PRICE_MONTHLY / _QUARTERLY / _YEARLY."
  value       = { for k, p in stripe_price.this : k => p.id }
}

output "payment_webhook_secret" {
  description = "Signing secret for the payment webhook. Copy into STRIPE_WEBHOOK_SECRET."
  value       = stripe_webhook_endpoint.payment.secret
  sensitive   = true
}

output "identity_webhook_secret" {
  description = "Signing secret for the identity webhook. Copy into STRIPE_WEBHOOK_SECRET_IDENTITY."
  value       = stripe_webhook_endpoint.identity.secret
  sensitive   = true
}
