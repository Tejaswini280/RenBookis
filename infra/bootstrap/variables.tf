variable "project_name" {
  description = "Project name used for naming."
  type        = string
}

variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "ap-south-1"
}

variable "default_tags" {
  description = "Default tags for all resources"
  type        = map(string)
  default = {
    Project = "RenBooks"
    Managed = "terraform"
  }
}
