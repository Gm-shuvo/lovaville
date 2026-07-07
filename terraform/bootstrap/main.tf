# Bootstrap module: provisions the S3 bucket that stores Terraform state for the
# other modules (e.g. ../stripe). Run ONCE with local state, out of band (not in
# the terraform.yml CI workflow):
#
#   cd terraform/bootstrap
#   terraform init
#   terraform apply -var="bucket_name=<your-tfstate-bucket>" -var="aws_region=<region>"

terraform {
  required_version = ">= 1.10.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

# Dedicated bucket for Terraform state. Kept separate from the application's
# uploads bucket so app IAM credentials never have access to state (which
# contains sensitive values like webhook signing secrets).
resource "aws_s3_bucket" "tfstate" {
  bucket = var.bucket_name

  tags = {
    Name      = var.bucket_name
    ManagedBy = "terraform"
    Purpose   = "terraform-remote-state"
  }
}

# Versioning lets us roll back to a previous state file if one is corrupted or
# an apply goes wrong.
resource "aws_s3_bucket_versioning" "tfstate" {
  bucket = aws_s3_bucket.tfstate.id

  versioning_configuration {
    status = "Enabled"
  }
}

# Server-Side Encryption (SSE): S3 encrypts the state file at rest. Important
# because state can contain secrets (e.g. Stripe webhook signing secrets).
resource "aws_s3_bucket_server_side_encryption_configuration" "tfstate" {
  bucket = aws_s3_bucket.tfstate.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
    bucket_key_enabled = true
  }
}

# State is never public. Block all forms of public access explicitly.
resource "aws_s3_bucket_public_access_block" "tfstate" {
  bucket = aws_s3_bucket.tfstate.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# The production plan/apply workflow parks saved plan files under the `plans/`
# prefix (see terraform-plan.yml). They contain secrets, so they live here —
# same SSE + IAM boundary as the state — rather than as GitHub artifacts. Expire
# them so they don't pile up; the `*.tfstate` objects are untouched (different
# prefix). Retention comfortably outlasts the review→dispatch window.
resource "aws_s3_bucket_lifecycle_configuration" "tfstate" {
  bucket = aws_s3_bucket.tfstate.id

  # Versioning is on, so old versions must be expired too or they linger.
  depends_on = [aws_s3_bucket_versioning.tfstate]

  rule {
    id     = "expire-saved-plans"
    status = "Enabled"

    filter {
      prefix = "plans/"
    }

    expiration {
      days = 14
    }

    noncurrent_version_expiration {
      noncurrent_days = 7
    }
  }
}
