variable "name" {
  type = string
}
variable "tags" {
  type    = map(string)
  default = {}
}

variable "api_domain_name" {
  type    = string
  default = ""
}

variable "domain_name" {
  type    = string
  default = ""
}

variable "certificate_arn" {
  type    = string
  default = ""
}

resource "aws_s3_bucket" "site" {
  bucket = var.name
  tags   = merge(var.tags, { Name = var.name })
}

resource "aws_s3_bucket_ownership_controls" "this" {
  bucket = aws_s3_bucket.site.id
  rule { object_ownership = "BucketOwnerPreferred" }
}

resource "aws_s3_bucket_acl" "this" {
  bucket     = aws_s3_bucket.site.id
  acl        = "private"
  depends_on = [aws_s3_bucket_ownership_controls.this]
}

resource "aws_s3_bucket_versioning" "this" {
  bucket = aws_s3_bucket.site.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "this" {
  bucket = aws_s3_bucket.site.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_cloudfront_origin_access_control" "oac" {
  name                              = "${var.name}-oac"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "cdn" {
  enabled             = true
  default_root_object = "index.html"

  # Add custom domain aliases when domain_name is provided
  aliases = var.domain_name != "" ? [var.domain_name] : []

  origin {
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name
    origin_id                = "s3-${aws_s3_bucket.site.id}"
    origin_access_control_id = aws_cloudfront_origin_access_control.oac.id
  }

  # Optional API origin (points to ALB) when api_domain_name is provided
  dynamic "origin" {
    for_each = var.api_domain_name == "" ? [] : [var.api_domain_name]
    content {
      domain_name = origin.value
      origin_id   = "api-origin"
      custom_origin_config {
        http_port              = 80
        https_port             = 443
        origin_protocol_policy = "http-only"
        origin_ssl_protocols   = ["TLSv1.2"]
      }
    }
  }

  default_cache_behavior {
    allowed_methods  = ["GET", "HEAD", "OPTIONS"]
    cached_methods   = ["GET", "HEAD"]
    target_origin_id = "s3-${aws_s3_bucket.site.id}"

    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }
    viewer_protocol_policy = "redirect-to-https"
    compress               = true
  }

  # Route /api/* to ALB via CloudFront when api_domain_name is provided
  dynamic "ordered_cache_behavior" {
    for_each = var.api_domain_name == "" ? [] : [1]
    content {
      path_pattern             = "/api/*"
      target_origin_id         = "api-origin"
      allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
      cached_methods           = ["GET", "HEAD", "OPTIONS"]
      viewer_protocol_policy   = "redirect-to-https"
      compress                 = true
      cache_policy_id          = data.aws_cloudfront_cache_policy.caching_disabled.id
      origin_request_policy_id = aws_cloudfront_origin_request_policy.api_all.id

      function_association {
        event_type   = "viewer-request"
        function_arn = aws_cloudfront_function.api_rewrite.arn
      }
    }
  }

  # WebSocket (socket.io) passthrough to API origin
  dynamic "ordered_cache_behavior" {
    for_each = var.api_domain_name == "" ? [] : [1]
    content {
      path_pattern             = "/socket.io/*"
      target_origin_id         = "api-origin"
      allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
      cached_methods           = ["GET", "HEAD", "OPTIONS"]
      viewer_protocol_policy   = "redirect-to-https"
      compress                 = true
      cache_policy_id          = data.aws_cloudfront_cache_policy.caching_disabled.id
      origin_request_policy_id = aws_cloudfront_origin_request_policy.api_all.id
    }
  }

  # Dev routes passthrough to API origin
  dynamic "ordered_cache_behavior" {
    for_each = var.api_domain_name == "" ? [] : [1]
    content {
      path_pattern             = "/dev/*"
      target_origin_id         = "api-origin"
      allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
      cached_methods           = ["GET", "HEAD", "OPTIONS"]
      viewer_protocol_policy   = "redirect-to-https"
      compress                 = true
      cache_policy_id          = data.aws_cloudfront_cache_policy.caching_disabled.id
      origin_request_policy_id = aws_cloudfront_origin_request_policy.api_all.id

      function_association {
        event_type   = "viewer-request"
        function_arn = aws_cloudfront_function.api_rewrite.arn
      }
    }
  }

  price_class = "PriceClass_100"

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = var.certificate_arn != "" ? var.certificate_arn : null
    cloudfront_default_certificate = var.certificate_arn == "" ? true : null
    ssl_support_method       = var.certificate_arn != "" ? "sni-only" : null
    minimum_protocol_version = var.certificate_arn != "" ? "TLSv1.2_2021" : null
  }

  # Error page configuration for SPA routing
  custom_error_response {
    error_code         = 403
    response_code      = "200"
    response_page_path = "/index.html"
  }

  custom_error_response {
    error_code         = 404
    response_code      = "200"
    response_page_path = "/index.html"
  }

  tags = merge(var.tags, { Name = "${var.name}-cdn" })
}

# Allow CloudFront (via OAC) to read from the private S3 bucket
resource "aws_s3_bucket_policy" "allow_cf_oac" {
  bucket = aws_s3_bucket.site.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "AllowCloudFrontServicePrincipalReadOnly"
        Effect    = "Allow"
        Principal = { Service = "cloudfront.amazonaws.com" }
        Action    = ["s3:GetObject"]
        Resource  = ["arn:aws:s3:::${aws_s3_bucket.site.id}/*"]
        Condition = {
          StringEquals = {
            "AWS:SourceArn" = aws_cloudfront_distribution.cdn.arn
          }
        }
      }
    ]
  })
}

output "bucket" { value = aws_s3_bucket.site.id }
output "distribution_id" { value = aws_cloudfront_distribution.cdn.id }
output "cdn_domain_name" { value = aws_cloudfront_distribution.cdn.domain_name }
output "cdn_hosted_zone_id" { value = aws_cloudfront_distribution.cdn.hosted_zone_id }

# Policies used for API behavior
resource "aws_cloudfront_origin_request_policy" "api_all" {
  name = "${var.name}-api-all"
  cookies_config {
    cookie_behavior = "all"
  }
  headers_config {
    header_behavior = "allViewer"
  }
  query_strings_config {
    query_string_behavior = "all"
  }
}

# CloudFront Function to pass through API requests without modification
resource "aws_cloudfront_function" "api_rewrite" {
  name    = "${var.name}-api-rewrite"
  runtime = "cloudfront-js-1.0"
  publish = true
  code    = <<EOT
function handler(event) {
  var request = event.request;
  // Pass through API requests without modification
  // The API server expects /api/* paths
  return request;
}
EOT
}

data "aws_cloudfront_cache_policy" "caching_disabled" { name = "Managed-CachingDisabled" }
