variable "aws_region" {
  type    = string
  default = "ap-south-1"
}

variable "github_org" {
  type    = string
  default = "renaissa"
}

variable "github_repo" {
  type    = string
  default = "renbooks"
}

variable "server_image" {
  type        = string
  description = "ECR image digest/tag for server"
  default     = "latest"
}

variable "receipts_bucket" {
  type    = string
  default = "renbooks-prod-receipts"
}

variable "db_username" {
  type    = string
  default = "renbooks_prod_user"
}

variable "db_password" {
  type      = string
  sensitive = true
}

variable "db_instance_class" {
  type    = string
  default = "db.t4g.small"
}

variable "db_multi_az" {
  type    = bool
  default = true
}

variable "desired_count" {
  type    = number
  default = 2
}

variable "cpu" {
  type    = number
  default = 512
}

variable "memory" {
  type    = number
  default = 1024
}

variable "default_tags" {
  type = map(string)
  default = {
    Project = "RenBooks"
    Env     = "prod"
    Managed = "terraform"
    Owner   = "Renaisaa AI Labs"
  }
}
