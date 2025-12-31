variable "name_prefix" {
  description = "Prefix for repository names"
  type        = string
}

variable "tags" {
  description = "Common tags"
  type        = map(string)
  default     = {}
}

resource "aws_ecr_repository" "server" {
  name = "${var.name_prefix}-server"
  image_scanning_configuration { scan_on_push = true }
  force_delete = true
  tags         = merge(var.tags, { Name = "${var.name_prefix}-server" })
}

resource "aws_ecr_lifecycle_policy" "server" {
  repository = aws_ecr_repository.server.name
  policy     = <<POLICY
{
  "rules": [
    {"rulePriority": 1, "description": "Keep last 15 images", "selection": {"tagStatus": "any", "countType": "imageCountMoreThan", "countNumber": 15}, "action": {"type": "expire"}}
  ]
}
POLICY
}

resource "aws_ecr_repository" "web" {
  name = "${var.name_prefix}-web"
  image_scanning_configuration { scan_on_push = true }
  force_delete = true
  tags         = merge(var.tags, { Name = "${var.name_prefix}-web" })
}

resource "aws_ecr_lifecycle_policy" "web" {
  repository = aws_ecr_repository.web.name
  policy     = aws_ecr_lifecycle_policy.server.policy
}

output "server_repository_url" {
  value = aws_ecr_repository.server.repository_url
}

output "web_repository_url" {
  value = aws_ecr_repository.web.repository_url
}
