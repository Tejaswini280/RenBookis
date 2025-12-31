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

locals {
  name = "renbooks-staging"
}

module "vpc" {
  source   = "../../modules/vpc"
  name     = local.name
  region   = var.aws_region
  vpc_cidr = "10.10.0.0/16"
  tags     = var.default_tags
}

module "ecr" {
  source      = "../../modules/ecr"
  name_prefix = local.name
  tags        = var.default_tags
}

# RDS dev: t4g.micro with schedule to stop via console or script
resource "random_password" "db" {
  length  = 20
  special = true
  # Exclude characters RDS forbids: '/', '@', '"', and spaces
  override_special = "!#$%&()*+,-.:;<=>?[]^_{|}~"
}

module "rds" {
  source              = "../../modules/rds"
  name                = local.name
  subnet_ids          = module.vpc.private_subnet_ids
  vpc_id              = module.vpc.vpc_id
  engine_version      = "16.10"
  db_username         = "renbooks_staging_user"
  db_name             = "renbooks_staging_db"
  db_password         = random_password.db.result
  instance_class      = "db.t4g.micro"
  multi_az            = false
  deletion_protection = false
  tags                = var.default_tags
}

# Security group ingress from ECS tasks to DB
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

# ECS service for server API
module "ecs_service" {
  source             = "../../modules/ecs_service"
  name               = "${local.name}-api"
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
  public_subnet_ids  = module.vpc.public_subnet_ids
  container_image    = var.server_image
  container_port     = 4000
  health_path        = "/api/health"
  desired_count      = 1
  cpu                = 512
  memory             = 1024
  env = {
    PORT         = "4000"
    DATABASE_URL = "postgresql://renbooks_staging_user:${urlencode(random_password.db.result)}@${module.rds.db_endpoint}:5432/renbooks_staging_db?schema=public&sslmode=require"
    S3_REGION    = var.aws_region
    S3_BUCKET    = var.receipts_bucket
    ENABLE_SEED  = "true"
    NODE_ENV     = "staging"
    JWT_SECRET   = "dev_secret_key_change_in_production"
  }
  tags = var.default_tags
}

# SPA hosting
module "web" {
  source          = "../../modules/s3_cf"
  name            = "${local.name}-web"
  tags            = var.default_tags
  api_domain_name = module.ecs_service.alb_dns_name
}

# Allow SPA origin to read images from receipts bucket via CORS (staging)
resource "aws_s3_bucket_cors_configuration" "receipts_cors" {
  bucket = var.receipts_bucket

  cors_rule {
    allowed_methods = ["GET", "HEAD"]
    allowed_origins = ["https://${module.web.cdn_domain_name}"]
    allowed_headers = ["*"]
    expose_headers  = ["ETag"]
    max_age_seconds = 3000
  }
}

# Remove public policy; use presigned URLs from API instead

# Outputs
output "db_password" {
  value     = random_password.db.result
  sensitive = true
}

output "DATABASE_URL" {
  value     = "postgresql://renbooks_staging_user:${urlencode(random_password.db.result)}@${module.rds.db_endpoint}:5432/renbooks_staging_db?schema=public&sslmode=require"
  sensitive = true
}

output "api_url" { value = "http://${module.ecs_service.alb_dns_name}" }
output "web_cdn" { value = module.web.cdn_domain_name }
output "ecr_server" { value = module.ecr.server_repository_url }
output "ecr_web" { value = module.ecr.web_repository_url }
output "gha_role_arn" { value = module.iam_oidc.gha_terraform_role_arn }
output "ecs_cluster" { value = module.ecs_service.cluster_name }
output "ecs_service" { value = module.ecs_service.service_name }
