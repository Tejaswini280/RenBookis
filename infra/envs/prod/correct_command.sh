aws iam create-policy-version \
  --policy-arn arn:aws:iam::489407728240:policy/renbooks-terraform-policy \
  --policy-document file://update_policy.json \
  --set-as-default
