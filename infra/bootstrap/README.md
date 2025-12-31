# Terraform Bootstrap

This stack creates the S3 bucket and DynamoDB table for Terraform remote state and state locking.

Steps:

1. Set AWS credentials for the target account and region.
2. In this directory, run:

```
terraform init
terraform apply -auto-approve -var "project_name=renbooks" -var "aws_region=ap-south-1"
```

3. Note the outputs:
- `tf_state_bucket`
- `tf_lock_table`

4. Put these values into the backend.conf files:
- `infra/envs/dev/backend.conf`
- `infra/envs/prod/backend.conf`

Then proceed with environment stacks.
