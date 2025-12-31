#!/usr/bin/env bash
set -euo pipefail

# Clean up local dev services and destroy AWS dev environment to save cost.
# Usage:
#   scripts/cleanup-dev.sh [--yes]
#
# Notes:
# - Requires: terraform, aws cli, docker (optional for local cleanup)
# - Non-interactive mode: pass --yes to skip confirmation

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
ENV_DIR="$ROOT_DIR/infra/envs/dev"
AWS_REGION="ap-south-1"

confirm() {
  if [[ "${AUTO_YES:-false}" == "true" ]]; then
    return 0
  fi
  echo "This will:"
  echo "- Stop and remove local Docker containers, networks, and volumes for this project"
  echo "- Run 'terraform destroy' for the dev environment (ALB, ECS, RDS, VPC, S3/CloudFront)"
  read -r -p "Proceed? (type YES to continue): " reply
  [[ "$reply" == "YES" ]]
}

AUTO_YES=false
if [[ "${1:-}" == "--yes" ]]; then AUTO_YES=true; fi

cd "$ROOT_DIR"

echo "[1/3] Cleaning local Docker resources (if any)..."
if command -v docker >/dev/null 2>&1; then
  if docker compose ls >/dev/null 2>&1; then
    docker compose down -v || true
  else
    echo "docker compose not available; skipping local Docker cleanup"
  fi
else
  echo "docker not installed; skipping local Docker cleanup"
fi

echo "[2/3] Confirm destructive action for AWS dev environment..."
confirm || { echo "Aborted."; exit 1; }

echo "[3/3] Destroying AWS dev environment via Terraform..."
cd "$ENV_DIR"
if [[ ! -f backend.conf ]]; then
  echo "backend.conf missing in $ENV_DIR. Ensure remote state is bootstrapped."
  exit 1
fi

terraform init -backend-config=backend.conf -upgrade

# Provide required variables with placeholders for destroy.
terraform destroy -auto-approve \
  -var "aws_region=$AWS_REGION" \
  -var "github_org=dummy" \
  -var "github_repo=dummy" \
  -var "server_image=dummy" \
  -var "receipts_bucket=" || {
  echo "Terraform destroy failed."; exit 1;
}

echo "Dev cleanup complete."


