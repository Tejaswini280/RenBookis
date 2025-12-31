terraform {
  required_version = ">= 1.6.0"
  required_providers {
    aws    = { source = "hashicorp/aws", version = ">= 5.0" }
    random = { source = "hashicorp/random", version = ">= 3.5" }
  }
  backend "s3" {}
}

provider "aws" {
  region = var.aws_region
  default_tags { tags = var.default_tags }
}

# Provider for us-east-1 (required for CloudFront certificates)
provider "aws" {
  alias  = "us-east-1"
  region = "us-east-1"
  default_tags { tags = var.default_tags }
}

locals { name = "renbooks-prod" }

module "vpc" {
  source   = "../../modules/vpc"
  name     = local.name
  region   = var.aws_region
  vpc_cidr = "10.20.0.0/16"
  tags     = var.default_tags
}

module "ecr" {
  source      = "../../modules/ecr"
  name_prefix = local.name
  tags        = var.default_tags
}

# RDS prod: multi-az optional based on input
module "rds" {
  source              = "../../modules/rds"
  name                = local.name
  subnet_ids          = module.vpc.private_subnet_ids
  vpc_id              = module.vpc.vpc_id
  engine_version      = "15.14"
  db_username         = var.db_username
  db_password         = var.db_password
  instance_class      = var.db_instance_class
  multi_az            = var.db_multi_az
  deletion_protection = true
  tags                = var.default_tags
}

# Allow ECS tasks to DB
resource "aws_security_group_rule" "ecs_to_db" {
  type                     = "ingress"
  security_group_id        = module.rds.db_sg_id
  from_port                = 5432
  to_port                  = 5432
  protocol                 = "tcp"
  source_security_group_id = module.ecs_service.service_sg_id
}

module "iam_oidc" {
  source       = "../../modules/iam_oidc"
  project_name = "renbooks"
  github_org   = var.github_org
  github_repo  = var.github_repo
}

module "ecs_service" {
  source             = "../../modules/ecs_service"
  name               = "${local.name}-api"
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
  public_subnet_ids  = module.vpc.public_subnet_ids
  container_image    = var.server_image
  container_port     = 4000
  health_path        = "/api/health"
  desired_count      = var.desired_count
  cpu                = var.cpu
  memory             = var.memory
  env = {
    PORT         = "4000"
    DATABASE_URL = "postgresql://${module.rds.db_endpoint}:5432/renbooks?user=${var.db_username}&password=${var.db_password}&schema=public"
    S3_REGION    = var.aws_region
    S3_BUCKET    = var.receipts_bucket
  }
  tags = var.default_tags
}

# SSL Certificate for custom domain (us-east-1 required for CloudFront)
resource "aws_acm_certificate" "cert" {
  provider          = aws.us-east-1
  domain_name       = "www.renbooks.ai"
  validation_method = "DNS"

  subject_alternative_names = [
    "renbooks.ai"
  ]

  lifecycle {
    create_before_destroy = true
  }

  tags = var.default_tags
}

# Certificate validation (you'll need to add DNS records)
resource "aws_acm_certificate_validation" "cert" {
  provider                = aws.us-east-1
  certificate_arn         = aws_acm_certificate.cert.arn
  validation_record_fqdns = [for record in aws_route53_record.cert_validation : record.fqdn]
}

# Route 53 hosted zone (create this if you don't have it)
data "aws_route53_zone" "main" {
  name = "renbooks.ai"
}

# DNS validation records for SSL certificate
resource "aws_route53_record" "cert_validation" {
  for_each = {
    for dvo in aws_acm_certificate.cert.domain_validation_options : dvo.domain_name => {
      name   = dvo.resource_record_name
      record = dvo.resource_record_value
      type   = dvo.resource_record_type
    }
  }

  allow_overwrite = true
  name            = each.value.name
  records         = [each.value.record]
  ttl             = 60
  type            = each.value.type
  zone_id         = data.aws_route53_zone.main.zone_id
}

# Route 53 record for CloudFront distribution
resource "aws_route53_record" "www" {
  zone_id = data.aws_route53_zone.main.zone_id
  name    = "www.renbooks.ai"
  type    = "A"

  alias {
    name                   = module.web.cdn_domain_name
    zone_id                = module.web.cdn_hosted_zone_id
    evaluate_target_health = false
  }
}

# Root domain redirect to www
resource "aws_route53_record" "root" {
  zone_id = data.aws_route53_zone.main.zone_id
  name    = "renbooks.ai"
  type    = "A"

  alias {
    name                   = module.web.cdn_domain_name
    zone_id                = module.web.cdn_hosted_zone_id
    evaluate_target_health = false
  }
}

module "web" {
  source = "../../modules/s3_cf"
  name   = "${local.name}-web"
  tags   = var.default_tags
  # Custom domain configuration
  domain_name     = "www.renbooks.ai"
  certificate_arn = aws_acm_certificate.cert.arn
}

output "api_url" { value = "http://${module.ecs_service.alb_dns_name}" }
output "web_cdn" { value = module.web.cdn_domain_name }
output "ecr_server" { value = module.ecr.server_repository_url }
output "ecr_web" { value = module.ecr.web_repository_url }
output "gha_role_arn" { value = module.iam_oidc.gha_terraform_role_arn }
