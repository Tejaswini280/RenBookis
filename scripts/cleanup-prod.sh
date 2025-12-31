#!/usr/bin/env bash
set -euo pipefail

# Cost-safe cleanup for prod: scales services to zero and offers full destroy with explicit flag.
# Usage:
#   scripts/cleanup-prod.sh scale-down   # default; scale ECS desired_count=0, disable CloudFront, retain RDS
#   scripts/cleanup-prod.sh destroy --yes # destructive: terraform destroy entire prod stack (requires vars)

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
ENV_DIR="$ROOT_DIR/infra/envs/prod"
AWS_REGION="ap-south-1"

ACTION="${1:-scale-down}"
AUTO_YES=false
if [[ "${2:-}" == "--yes" ]]; then AUTO_YES=true; fi

confirm_destroy() {
  if [[ "$AUTO_YES" == "true" ]]; then return 0; fi
  echo "WARNING: This will destroy prod infrastructure (ALB, ECS, RDS, VPC, S3/CloudFront, ECR)."
  read -r -p "Type DESTROY to proceed: " ans
  [[ "$ans" == "DESTROY" ]]
}

case "$ACTION" in
  scale-down)
    echo "[prod] Scaling down to minimize costs..."
    echo "- ECS desired_count -> 0 (via Terraform)"
    echo "- CloudFront set to disabled (via Terraform)"
    echo "- RDS retained"
    cd "$ENV_DIR"
    if [[ ! -f backend.conf ]]; then
      echo "backend.conf missing in $ENV_DIR. Ensure remote state is bootstrapped."
      exit 1
    fi
    terraform init -backend-config=backend.conf -upgrade
    # Use the same module but override to 0 tasks. Keep existing size vars for CPU/mem; they won’t matter.
    terraform apply -auto-approve \
      -var "aws_region=$AWS_REGION" \
      -var "github_org=dummy" \
      -var "github_repo=dummy" \
      -var "server_image=dummy" \
      -var "receipts_bucket=dummy" \
      -var "db_username=placeholder" \
      -var "db_password=placeholder" \
      -var "desired_count=0"
    echo "Prod scale-down complete."
    ;;

  destroy)
    echo "[prod] Full destroy requested."
    confirm_destroy || { echo "Aborted."; exit 1; }
    cd "$ENV_DIR"
    if [[ ! -f backend.conf ]]; then
      echo "backend.conf missing in $ENV_DIR. Ensure remote state is bootstrapped."
      exit 1
    fi
    terraform init -backend-config=backend.conf -upgrade
    terraform destroy -auto-approve \
      -var "aws_region=$AWS_REGION" \
      -var "github_org=dummy" \
      -var "github_repo=dummy" \
      -var "server_image=dummy" \
      -var "receipts_bucket=dummy" \
      -var "db_username=placeholder" \
      -var "db_password=placeholder" \
      -var "desired_count=0"
    echo "Prod destroy complete."
    ;;

  *)
    echo "Unknown action: $ACTION"
    echo "Usage: $0 [scale-down|destroy --yes]"
    exit 2
    ;;
esac


