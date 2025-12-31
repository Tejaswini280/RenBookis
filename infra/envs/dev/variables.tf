variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "github_org" {
  type = string
}

variable "github_repo" {
  type = string
}

variable "server_image" {
  type        = string
  description = "ECR image for server, e.g., x.dkr.ecr.ap-south-1.amazonaws.com/renbooks-staging-server:sha"
}

variable "receipts_bucket" {
  type    = string
  default = ""
}

variable "default_tags" {
  type = map(string)
  default = {
    Project    = "RenBooks"
    Env        = "dev"
    Managed    = "terraform"
    CostCenter = "engineering"
  }
}
