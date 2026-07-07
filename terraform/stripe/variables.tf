variable "app_base_url" {
  description = <<-EOT
    Public base URL of the environment (no trailing slash, e.g. https://app.example.com).
    Webhook endpoints are built as "<app_base_url>/api/..."; the nginx `location /api/`
    rule proxies to the API gateway and strips the `/api` prefix. Supplied by CI as
    TF_VAR_app_base_url, sourced from each environment's APP_BASE_URL value.
  EOT
  type        = string

  validation {
    condition     = can(regex("^https://", var.app_base_url)) && !can(regex("/$", var.app_base_url))
    error_message = "app_base_url must start with https:// and must not end with a trailing slash."
  }
}

# --- GitHub provider inputs (used by github.tf to write Actions secrets) ---

variable "github_owner" {
  description = "GitHub org/user that owns the repository. Supplied by CI from github.repository_owner."
  type        = string
}

variable "github_repository" {
  description = "Repository name (without owner). Supplied by CI from the workflow context."
  type        = string
}

variable "github_environment" {
  description = "GitHub Actions environment whose secrets Terraform writes (e.g. production or staging)."
  type        = string
}

variable "github_token" {
  description = "GitHub token with Actions secrets write access, for the github provider. Supplied by CI as TF_VAR_github_token."
  type        = string
  sensitive   = true
}
