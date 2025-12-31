variable "name" {
  type = string
}
variable "engine_version" {
  type    = string
  default = "14.9"
}
variable "subnet_ids" {
  type = list(string)
}
variable "vpc_id" {
  type = string
}
variable "db_username" {
  type = string
}
variable "db_password" {
  type = string
}
variable "db_name" {
  type    = string
  default = "postgres"
}
variable "multi_az" {
  type    = bool
  default = false
}
variable "deletion_protection" {
  type    = bool
  default = false
}
variable "instance_class" {
  type    = string
  default = "db.t4g.micro"
}
variable "tags" {
  type    = map(string)
  default = {}
}

resource "aws_db_subnet_group" "this" {
  name       = "${var.name}-db-subnets"
  subnet_ids = var.subnet_ids
  tags       = merge(var.tags, { Name = "${var.name}-db-subnets" })
}

resource "aws_security_group" "db" {
  name        = "${var.name}-db-sg"
  description = "DB access"
  vpc_id      = var.vpc_id
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = merge(var.tags, { Name = "${var.name}-db-sg" })
}

# Ingress left to caller to allow from ECS tasks only

resource "aws_db_instance" "this" {
  identifier                 = "${var.name}-pg"
  engine                     = "postgres"
  engine_version             = var.engine_version
  instance_class             = var.instance_class
  allocated_storage          = 20
  username                   = var.db_username
  password                   = var.db_password
  db_name                    = var.db_name
  db_subnet_group_name       = aws_db_subnet_group.this.name
  vpc_security_group_ids     = [aws_security_group.db.id]
  multi_az                   = var.multi_az
  deletion_protection        = var.deletion_protection
  skip_final_snapshot        = true
  publicly_accessible        = false
  storage_encrypted          = true
  backup_retention_period    = 7
  apply_immediately          = true
  auto_minor_version_upgrade = true
  tags                       = merge(var.tags, { Name = "${var.name}-pg" })
}

output "db_endpoint" { value = aws_db_instance.this.address }
output "db_port" { value = aws_db_instance.this.port }
output "db_sg_id" { value = aws_security_group.db.id }
