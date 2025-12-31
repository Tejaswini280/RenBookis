output "server_repository_arn" {
  value = aws_ecr_repository.server.arn
}

output "web_repository_arn" {
  value = aws_ecr_repository.web.arn
}
