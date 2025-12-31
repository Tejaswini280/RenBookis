variable "project_name" { type = string }
variable "github_org" { type = string }
variable "github_repo" { type = string }

# OIDC provider for GitHub Actions
resource "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
  client_id_list = [
    "sts.amazonaws.com"
  ]
  thumbprint_list = [
    "6938fd4d98bab03faadb97b34396831e3780aea1"
  ]
}

# Terraform role assumable by GitHub Actions on dev/prod branches
resource "aws_iam_role" "gha_terraform" {
  name = "${var.project_name}-gha-terraform"
  assume_role_policy = jsonencode({
    Version = "2012-10-17",
    Statement = [{
      Effect    = "Allow",
      Principal = { Federated = aws_iam_openid_connect_provider.github.arn },
      Action    = "sts:AssumeRoleWithWebIdentity",
      Condition = {
        StringLike = {
          "token.actions.githubusercontent.com:sub" : [
            "repo:${var.github_org}/${var.github_repo}:ref:refs/heads/dev",
            "repo:${var.github_org}/${var.github_repo}:ref:refs/heads/main"
          ]
        }
      }
    }]
  })
}

# Terraform policy with comprehensive AWS permissions
resource "aws_iam_policy" "terraform" {
  name   = "${var.project_name}-terraform-policy"
  policy = jsonencode({
    Version = "2012-10-17",
    Statement = [
      {
        Effect = "Allow",
        Action = [
          "ec2:*",
          "iam:*",
          "ecr:*",
          "ecs:*",
          "elasticloadbalancing:*",
          "rds:*",
          "cloudwatch:*",
          "logs:*",
          "s3:*",
          "cloudfront:*",
          "dynamodb:*",
          "ssm:*",
          "secretsmanager:*",
          "application-autoscaling:*"
        ],
        Resource = "*"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "attach" {
  role       = aws_iam_role.gha_terraform.name
  policy_arn = aws_iam_policy.terraform.arn
}

output "oidc_provider_arn" { value = aws_iam_openid_connect_provider.github.arn }
output "gha_terraform_role_arn" { value = aws_iam_role.gha_terraform.arn }
