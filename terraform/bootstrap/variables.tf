variable "aws_region" {
  description = "AWS region for the Terraform state bucket. Match the region used by the rest of your AWS infrastructure."
  type        = string
}

variable "bucket_name" {
  description = "Globally unique name for the dedicated S3 bucket that stores Terraform state (e.g. circle-of-friends-plus-tfstate)."
  type        = string
}
