# ImFired AWS Infrastructure (Terraform)

This Terraform stack provisions production baseline infrastructure for ImFired.

## What it creates

- VPC with public/private subnets
- ECS Fargate cluster for API + Worker services
- RDS PostgreSQL (Multi-AZ capable config hook)
- ElastiCache Redis
- S3 bucket for resumes and media
- CloudWatch log groups
- IAM roles for ECS tasks

## Usage

1. Copy `terraform.tfvars.example` to `terraform.tfvars`.
2. Fill required values.
3. Run:

```bash
terraform init
terraform plan
terraform apply
```

## Notes

- This is a modular baseline; expand with WAF, OpenSearch, Cognito, and Route53 in the next pass.
- Keep secrets in AWS Secrets Manager, not in tfvars.
