# Database Map - MarketingPricing Page

## Overview
The MarketingPricing page is currently a static marketing page that does not interact with any database. All pricing information is hardcoded or managed within React components. However, for a fully functional pricing page with dynamic pricing, plan management, analytics, and enterprise features, several database tables would be involved for pricing plans, features, subscriptions, and analytics.

## Potential Database Tables (Future Implementation)

### Pricing Plan Management Tables

#### pricing_plans
**Purpose**: Store pricing plan information and configurations
**Key Fields**:
- `id` (Primary Key)
- `name` (plan name, e.g., 'Starter', 'Professional', 'Enterprise')
- `display_name` (marketing-friendly name)
- `description` (plan description for marketing)
- `price_monthly` (monthly price in cents)
- `price_yearly` (yearly price in cents)
- `currency` ('USD', 'EUR', etc.)
- `billing_cycle` ('monthly', 'yearly')
- `is_active` (plan is currently available)
- `is_popular` (plan is highlighted as popular/recommended)
- `display_order` (order in pricing page display)
- `max_users` (user limit for plan, optional)
- `storage_limit` (storage limit in GB, optional)
- `api_limit` (API call limit, optional)
- `created_at`, `updated_at`

**Relationships**:
- One-to-many: plans → `plan_features`
- One-to-many: plans → `pricing_analytics`
- One-to-many: plans → `subscriptions`

**Usage in MarketingPricing**:
- **Plan Display**: Show plan cards with pricing and features
- **Plan Comparison**: Enable side-by-side plan comparisons
- **Signup Attribution**: Track which plans drive signups

#### plan_features
**Purpose**: Store features included in each pricing plan
**Key Fields**:
- `id` (Primary Key)
- `plan_id` (Foreign Key to pricing_plans)
- `feature_name` (feature display name)
- `feature_description` (brief feature description)
- `is_included` (feature included in this plan)
- `is_unlimited` (unlimited usage of this feature)
- `limit_value` (usage limit if not unlimited)
- `limit_unit` ('users', 'GB', 'calls', etc.)
- `display_order` (order in feature list)
- `category` ('core', 'advanced', 'enterprise')
- `created_at`

**Relationships**:
- Many-to-one: `plan_id` → `pricing_plans.id`

**Usage in MarketingPricing**:
- **Feature Lists**: Display features included in each plan
- **Plan Comparison**: Show feature differences between plans
- **Value Communication**: Highlight valuable features per plan

### Dynamic Pricing Tables

#### pricing_discounts
**Purpose**: Manage promotional discounts and special pricing
**Key Fields**:
- `id` (Primary Key)
- `plan_id` (Foreign Key to pricing_plans, optional for global discounts)
- `discount_code` (promo code for discount)
- `discount_type` ('percentage', 'fixed_amount', 'free_trial')
- `discount_value` (discount amount or percentage)
- `valid_from` (discount start date)
- `valid_until` (discount end date)
- `max_uses` (maximum number of uses)
- `current_uses` (current number of uses)
- `is_active` (discount is currently available)
- `created_at`, `updated_at`

**Relationships**:
- Many-to-one: `plan_id` → `pricing_plans.id` (optional)

**Usage in MarketingPricing**:
- **Promotional Pricing**: Display discounted pricing on marketing page
- **Special Offers**: Show limited-time pricing promotions
- **Conversion Optimization**: Use discounts to improve signup rates

#### regional_pricing
**Purpose**: Support multi-currency and regional pricing variations
**Key Fields**:
- `id` (Primary Key)
- `plan_id` (Foreign Key to pricing_plans)
- `region_code` ('US', 'EU', 'ASIA', etc.)
- `currency_code` ('USD', 'EUR', 'GBP', etc.)
- `price_monthly_local` (monthly price in local currency)
- `price_yearly_local` (yearly price in local currency)
- `exchange_rate_used` (exchange rate used for calculation)
- `tax_rate` (local tax rate percentage)
- `is_active` (regional pricing is active)
- `created_at`, `updated_at`

**Relationships**:
- Many-to-one: `plan_id` → `pricing_plans.id`

**Usage in MarketingPricing**:
- **International Pricing**: Show pricing in user's local currency
- **Regional Compliance**: Meet local pricing and tax requirements
- **Currency Conversion**: Automatic currency display based on location

### Analytics and Conversion Tables

#### pricing_page_views
**Purpose**: Track visits and interactions on the pricing page
**Key Fields**:
- `id` (Primary Key)
- `session_id` (user session identifier)
- `user_id` (registered user ID, optional)
- `page_url` ('/pricing', '/pricing/compare', etc.)
- `referrer` (where user came from)
- `utm_source`, `utm_medium`, `utm_campaign` (campaign tracking)
- `user_agent` (browser/device information)
- `ip_address` (anonymized IP for geography)
- `country_code` (user location)
- `viewed_at` (timestamp of page view)

**Relationships**:
- Many-to-one: `user_id` → `users.id` (optional)

**Usage in MarketingPricing**:
- **Page Analytics**: Track pricing page traffic and engagement
- **User Journey**: Understand how users find and interact with pricing
- **Conversion Attribution**: Link pricing views to final conversions

#### pricing_interactions
**Purpose**: Track specific user interactions on the pricing page
**Key Fields**:
- `id` (Primary Key)
- `session_id` (Foreign Key to user sessions)
- `interaction_type` ('plan_view', 'plan_click', 'billing_toggle', 'comparison_view')
- `plan_id` (Foreign Key to pricing_plans, optional)
- `element_clicked` (specific element that was interacted with)
- `interaction_value` (additional data like billing cycle chosen)
- `timestamp` (interaction timestamp)
- `page_section` ('hero', 'plans', 'comparison', 'faq')

**Relationships**:
- Many-to-one: `session_id` → `pricing_page_views.session_id`
- Many-to-one: `plan_id` → `pricing_plans.id` (optional)

**Usage in MarketingPricing**:
- **User Behavior**: Detailed tracking of pricing page interactions
- **Plan Popularity**: Which plans users view and click most
- **Optimization Insights**: Data for improving pricing page effectiveness

#### pricing_conversions
**Purpose**: Track conversions from pricing page to signups
**Key Fields**:
- `id` (Primary Key)
- `session_id` (Foreign Key to user sessions)
- `plan_selected` (Foreign Key to pricing_plans)
- `billing_cycle` ('monthly', 'yearly')
- `discount_applied` (Foreign Key to pricing_discounts, optional)
- `signup_started_at` (when user initiated signup)
- `signup_completed_at` (when signup was completed, optional)
- `conversion_value` (monetary value of the conversion)
- `attribution_data` (additional conversion attribution data)

**Relationships**:
- Many-to-one: `session_id` → `pricing_page_views.session_id`
- Many-to-one: `plan_selected` → `pricing_plans.id`
- Many-to-one: `discount_applied` → `pricing_discounts.id` (optional)

**Usage in MarketingPricing**:
- **Conversion Tracking**: Measure pricing page effectiveness
- **Revenue Attribution**: Link pricing interactions to revenue
- **Plan Performance**: Which plans convert best
- **ROI Measurement**: Calculate return on pricing page investment

### Enterprise and Custom Pricing Tables

#### custom_pricing_quotes
**Purpose**: Manage custom pricing quotes for enterprise customers
**Key Fields**:
- `id` (Primary Key)
- `company_name` (prospect company name)
- `contact_name` (primary contact person)
- `contact_email` (contact email address)
- `contact_phone` (contact phone number)
- `company_size` (number of employees or company size category)
- `requirements` (specific requirements or use case)
- `proposed_plan` (base plan they're interested in)
- `custom_price_monthly` (negotiated monthly price)
- `custom_price_yearly` (negotiated yearly price)
- `special_terms` (any special terms or conditions)
- `quote_status` ('draft', 'sent', 'accepted', 'rejected')
- `valid_until` (quote expiration date)
- `created_at`, `updated_at`

**Relationships**:
- Many-to-one: `proposed_plan` → `pricing_plans.id`

**Usage in MarketingPricing**:
- **Enterprise Sales**: Support for large organization custom pricing
- **Quote Management**: Track custom pricing negotiations
- **Sales Pipeline**: Enterprise leads from pricing page

#### enterprise_features
**Purpose**: Track enterprise-specific features and add-ons
**Key Fields**:
- `id` (Primary Key)
- `feature_name` (enterprise feature name)
- `description` (feature description)
- `pricing_model` ('per_user', 'flat_fee', 'percentage')
- `base_price` (base pricing for the feature)
- `is_required` (required for enterprise plans)
- `max_users` (user limit for user-based pricing)
- `created_at`, `updated_at`

**Relationships**:
- None (standalone enterprise features)

**Usage in MarketingPricing**:
- **Enterprise Customization**: Additional features for large organizations
- **Scalable Pricing**: User-based or usage-based enterprise features
- **Complex Sales**: Support for enterprise sales processes

## Query Patterns for Pricing Analytics

### Pricing Display Queries
```sql
-- Active pricing plans ordered for display
SELECT id, name, display_name, description, price_monthly, price_yearly, 
       currency, is_popular, display_order
FROM pricing_plans
WHERE is_active = true
ORDER BY display_order ASC;

-- Features included in each plan
SELECT pf.feature_name, pf.feature_description, pf.is_included, 
       pf.limit_value, pf.limit_unit, pf.category
FROM plan_features pf
JOIN pricing_plans pp ON pf.plan_id = pp.id
WHERE pp.is_active = true
ORDER BY pp.display_order, pf.display_order;
```

### Conversion and Analytics Queries
```sql
-- Most viewed pricing plans in last 30 days
SELECT pp.name, COUNT(*) as view_count
FROM pricing_interactions pi
JOIN pricing_plans pp ON pi.plan_id = pp.id
WHERE pi.interaction_type = 'plan_view' 
  AND pi.timestamp >= NOW() - INTERVAL '30 days'
GROUP BY pp.id, pp.name
ORDER BY view_count DESC;

-- Conversion rates by plan
SELECT pp.name, 
       COUNT(DISTINCT pi.session_id) as views,
       COUNT(DISTINCT pc.id) as conversions,
       ROUND(COUNT(DISTINCT pc.id) * 100.0 / COUNT(DISTINCT pi.session_id), 2) as conversion_rate
FROM pricing_plans pp
LEFT JOIN pricing_interactions pi ON pp.id = pi.plan_id AND pi.interaction_type = 'plan_view'
LEFT JOIN pricing_conversions pc ON pp.id = pc.plan_selected
WHERE pi.timestamp >= NOW() - INTERVAL '90 days'
GROUP BY pp.id, pp.name
ORDER BY conversion_rate DESC;
```

### Regional Pricing Queries
```sql
-- Regional pricing for a specific plan and region
SELECT rp.currency_code, rp.price_monthly_local, rp.price_yearly_local, 
       rp.tax_rate, rp.exchange_rate_used
FROM regional_pricing rp
JOIN pricing_plans pp ON rp.plan_id = pp.id
WHERE pp.id = ? AND rp.region_code = ? AND rp.is_active = true;

-- Available discounts for current date
SELECT discount_code, discount_type, discount_value, max_uses - current_uses as uses_remaining
FROM pricing_discounts
WHERE is_active = true 
  AND valid_from <= CURRENT_DATE 
  AND valid_until >= CURRENT_DATE
  AND (max_uses IS NULL OR current_uses < max_uses);
```

## Performance Considerations

### Query Optimization
1. **Indexing Strategy**:
   - `pricing_plans(is_active, display_order)`
   - `plan_features(plan_id, display_order)`
   - `pricing_interactions(plan_id, interaction_type, timestamp)`
   - `pricing_conversions(plan_selected, signup_completed_at)`

2. **Caching Strategy**:
   - Redis caching for pricing plans (changes infrequently)
   - CDN caching for pricing page content
   - Application-level caching for regional pricing

3. **Query Efficiency**:
   - Pre-computed plan-feature relationships
   - Efficient JOINs for pricing analytics
   - Limited result sets for high-traffic queries

### Scalability Challenges
1. **Analytics Volume**: Handle high volume of pricing interactions
2. **Regional Pricing**: Support multiple currencies and regions
3. **Custom Pricing**: Manage enterprise custom pricing quotes
4. **Real-time Updates**: Handle pricing changes and updates

## Security & Compliance

### Pricing Security
- **Price Integrity**: Pricing data must be accurate and auditable
- **Access Control**: Pricing management restricted to authorized users
- **Audit Trail**: All pricing changes logged for compliance
- **Data Validation**: Server-side validation of pricing calculations

### Privacy Compliance
- **Analytics Privacy**: Pricing interaction tracking respects user privacy
- **Personal Data**: Contact information in quotes properly protected
- **GDPR Compliance**: European privacy protection for pricing data
- **Data Retention**: Appropriate retention periods for pricing analytics

### Financial Compliance
- **Pricing Accuracy**: All prices must be accurate and legally compliant
- **Contract Alignment**: Pricing matches legal contract terms
- **Regulatory Compliance**: Pricing follows financial regulations
- **Transparency**: Clear pricing terms and conditions

## Backup and Recovery

### Critical Pricing Data
- **Plan Information**: Core pricing plans and features
- **Regional Pricing**: International pricing configurations
- **Discount Data**: Promotional pricing and discount codes
- **Analytics History**: Historical pricing performance data

### Recovery Scenarios
- **Pricing Data Loss**: Restore from backup with version control
- **Regional Data Loss**: Recreate from currency exchange records
- **Discount Loss**: Regenerate discount codes from marketing records
- **Analytics Loss**: Rebuild from external analytics systems

## Integration with External Systems

### Payment Processing Systems
- **Stripe/Webhook Integration**: Sync pricing plans with payment processor
- **Subscription Management**: Real-time sync of active subscriptions
- **Billing Updates**: Automatic updates when pricing changes
- **Failed Payment Handling**: Pricing adjustments for payment failures

### Customer Relationship Management
- **Lead Tracking**: Pricing page leads integrated with CRM
- **Quote Management**: Custom pricing quotes in CRM pipeline
- **Account Creation**: New signups automatically create CRM records
- **Sales Attribution**: Pricing interactions linked to sales activities

### Marketing Automation Platforms
- **Lead Nurturing**: Pricing page visitors added to nurture campaigns
- **Email Sequences**: Automated follow-up based on pricing interactions
- **Behavioral Triggers**: Actions based on pricing page behavior
- **Attribution Tracking**: Multi-touch attribution including pricing page

### Business Intelligence Tools
- **Pricing Analytics**: Detailed pricing performance dashboards
- **Conversion Funnels**: Complete pricing-to-customer journey analysis
- **Revenue Attribution**: Revenue tracking from pricing page sources
- **Competitive Analysis**: Pricing performance vs. market benchmarks
