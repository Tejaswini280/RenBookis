# Database Map - MarketingAbout Page

## Overview
The MarketingAbout page is currently a static marketing page that does not interact with any database. All content is hardcoded or managed within React components. However, for a fully functional about page with dynamic content, several database tables would be involved for team information, company achievements, news, and content management.

## Potential Database Tables (Future Implementation)

### Team Management Tables

#### team_members
**Purpose**: Store team member information for display on about page
**Key Fields**:
- `id` (Primary Key)
- `name` (full name)
- `title` (job title/role)
- `bio` (short biography)
- `photo_url` (profile photo URL)
- `email` (contact email, optional for public display)
- `linkedin_url` (LinkedIn profile URL)
- `twitter_handle` (Twitter username)
- `is_active` (currently employed)
- `display_order` (order in team listing)
- `created_at`, `updated_at`

**Relationships**:
- None (standalone team data)

**Usage in MarketingAbout**:
- **Team Display**: Show team member cards with photos and bios
- **Contact Integration**: Optional contact links for team members
- **Social Proof**: Team member social media presence

#### team_departments
**Purpose**: Organize team members by departments or functional areas
**Key Fields**:
- `id` (Primary Key)
- `name` (department name)
- `description` (department purpose)
- `display_order` (order in department listing)
- `is_active` (department is active)

**Relationships**:
- One-to-many: departments → team_members

**Usage in MarketingAbout**:
- **Team Organization**: Group team members by department
- **Department Showcase**: Highlight different company functions
- **Navigation**: Allow filtering team by department

### Company Information Tables

#### company_info
**Purpose**: Store core company information and mission data
**Key Fields**:
- `id` (Primary Key, single record expected)
- `mission_statement` (company mission text)
- `vision_statement` (company vision text)
- `about_content` (detailed about page content)
- `founded_year` (year company was founded)
- `headquarters` (headquarters location)
- `employee_count` (current employee count)
- `customer_count` (number of customers served)
- `last_updated` (content last modification date)

**Relationships**:
- None (singleton table)

**Usage in MarketingAbout**:
- **Mission Display**: Show company mission and vision
- **About Content**: Dynamic about page text content
- **Statistics Display**: Company size and impact metrics

#### company_achievements
**Purpose**: Track and display company milestones and achievements
**Key Fields**:
- `id` (Primary Key)
- `title` (achievement title)
- `description` (achievement details)
- `achievement_date` (when achievement occurred)
- `category` ('funding', 'growth', 'awards', 'partnerships', 'product')
- `is_featured` (highlight this achievement)
- `display_order` (order in achievement timeline)
- `created_at`

**Relationships**:
- None (standalone achievement data)

**Usage in MarketingAbout**:
- **Achievement Showcase**: Display company milestones
- **Timeline View**: Create visual achievement timeline
- **Trust Building**: Demonstrate company credibility

### News and Content Tables

#### company_news
**Purpose**: Store company news articles and announcements
**Key Fields**:
- `id` (Primary Key)
- `title` (news article title)
- `slug` (URL-friendly identifier)
- `content` (full article content)
- `excerpt` (short summary for previews)
- `publish_date` (when article was published)
- `author_id` (Foreign Key to team_members)
- `category` ('product', 'company', 'industry', 'press')
- `featured_image_url` (article hero image)
- `is_published` (article is live)
- `seo_title` (SEO-specific title)
- `seo_description` (SEO meta description)
- `created_at`, `updated_at`

**Relationships**:
- Many-to-one: `author_id` → `team_members.id`

**Usage in MarketingAbout**:
- **News Integration**: Display recent company news
- **Content Hub**: Link to full news articles
- **SEO Benefits**: Additional indexed content

#### press_releases
**Purpose**: Store official press releases and media coverage
**Key Fields**:
- `id` (Primary Key)
- `title` (press release title)
- `slug` (URL identifier)
- `content` (full press release text)
- `publish_date` (official release date)
- `contact_name` (press contact person)
- `contact_email` (press contact email)
- `distribution_list` (media outlets contacted)
- `is_published` (release is public)
- `created_at`

**Relationships**:
- None (standalone press content)

**Usage in MarketingAbout**:
- **Media Coverage**: Showcase press mentions
- **Credibility Building**: Demonstrate media recognition
- **Journalist Access**: Provide press release archive

### Content Management Tables

#### about_page_content
**Purpose**: Manage dynamic content sections for the about page
**Key Fields**:
- `id` (Primary Key)
- `section_name` ('hero', 'mission', 'team', 'achievements', 'contact')
- `content_type` ('text', 'html', 'image', 'video')
- `content` (section content)
- `is_active` (section is currently displayed)
- `display_order` (order of sections on page)
- `last_updated` (content modification date)
- `updated_by` (user who last updated content)

**Relationships**:
- Many-to-one: `updated_by` → `users.id` (if content managed by internal users)

**Usage in MarketingAbout**:
- **Dynamic Content**: API-driven content updates
- **A/B Testing**: Test different content variations
- **Content Management**: Easy content updates without code changes

#### content_versions
**Purpose**: Track content changes and maintain revision history
**Key Fields**:
- `id` (Primary Key)
- `content_id` (Foreign Key to about_page_content)
- `content_version` (version number)
- `content_data` (full content at this version)
- `changed_by` (user who made the change)
- `change_reason` (reason for content change)
- `created_at`

**Relationships**:
- Many-to-one: `content_id` → `about_page_content.id`
- Many-to-one: `changed_by` → `users.id`

**Usage in MarketingAbout**:
- **Content History**: Track content evolution
- **Rollback Capability**: Revert to previous content versions
- **Audit Trail**: Who changed what and when

## Query Patterns for About Page

### Team Display Queries
```sql
-- Active team members ordered by display order
SELECT name, title, bio, photo_url, linkedin_url, twitter_handle
FROM team_members
WHERE is_active = true
ORDER BY display_order ASC;

-- Team members by department
SELECT tm.name, tm.title, tm.bio, td.name as department
FROM team_members tm
LEFT JOIN team_departments td ON tm.department_id = td.id
WHERE tm.is_active = true AND td.is_active = true
ORDER BY td.display_order, tm.display_order;
```

### Company Information Queries
```sql
-- Core company information
SELECT mission_statement, vision_statement, about_content,
       founded_year, headquarters, employee_count, customer_count
FROM company_info
WHERE id = 1; -- Singleton record

-- Featured achievements for about page
SELECT title, description, achievement_date, category
FROM company_achievements
WHERE is_featured = true
ORDER BY achievement_date DESC
LIMIT 6;
```

### Content Management Queries
```sql
-- Active about page sections
SELECT section_name, content_type, content
FROM about_page_content
WHERE is_active = true
ORDER BY display_order ASC;

-- Recent company news for about page
SELECT title, excerpt, publish_date, featured_image_url, slug
FROM company_news
WHERE is_published = true
ORDER BY publish_date DESC
LIMIT 3;
```

## Performance Considerations

### Query Optimization
1. **Indexing Strategy**:
   - `team_members(is_active, display_order)`
   - `company_achievements(is_featured, achievement_date)`
   - `company_news(is_published, publish_date)`
   - `about_page_content(is_active, display_order)`

2. **Caching Strategy**:
   - Redis caching for team member data (changes infrequently)
   - CDN caching for about page content
   - Application-level caching for company statistics

3. **Query Efficiency**:
   - Singleton queries for company info
   - Limited result sets for news and achievements
   - Optimized JOINs for team department queries

### Scalability Challenges
1. **Team Growth**: Handle increasing team member counts
2. **Content Volume**: Manage growing news and achievement data
3. **Concurrent Access**: Handle multiple visitors accessing about page
4. **Content Updates**: Frequent content changes and caching invalidation

## Security & Compliance

### Data Protection
- **Public Data**: About content is intended for public consumption
- **PII Considerations**: Team member personal information handling
- **Content Validation**: Server-side validation of all content updates
- **Access Control**: Content management restricted to authorized users

### Privacy Compliance
- **Team Data Privacy**: Team member information consent and rights
- **Photo Usage**: Image usage permissions and rights
- **Contact Information**: Optional display of contact details
- **Data Retention**: Appropriate retention periods for team data

### Content Compliance
- **Truth in Advertising**: All company claims must be accurate
- **Media Permissions**: Press release and news content usage rights
- **International Compliance**: Content compliance across jurisdictions
- **Accessibility**: Content must meet accessibility standards

## Backup and Recovery

### Critical About Data
- **Company Information**: Core company mission and statistics
- **Team Member Data**: Current team member profiles and photos
- **Achievement Records**: Company milestone and credibility data
- **Content Assets**: Images, videos, and media assets

### Recovery Scenarios
- **Content Loss**: Restore from version history backups
- **Team Data Recovery**: Rebuild from HR system backups
- **Achievement Recovery**: Recreate from company records
- **Media Asset Recovery**: Restore from media library backups

## Integration with External Systems

### HR Systems
- **Employee Data Sync**: Import team member data from HR system
- **Photo Management**: Sync employee photos from HR platform
- **Department Structure**: Maintain organizational hierarchy
- **Status Updates**: Track employee status changes

### Content Management Systems
- **CMS Integration**: Connect with headless CMS for content management
- **Media Library**: Centralized media asset management
- **Workflow**: Content approval and publishing workflows
- **Version Control**: Content versioning and rollback capabilities

### Analytics Platforms
- **Content Performance**: Track which about content performs best
- **User Engagement**: Monitor how visitors interact with about page
- **Conversion Attribution**: Track about page contribution to conversions
- **A/B Testing**: Test different about page content variations

## Monitoring and Alerting

### Content Monitoring
- **Content Freshness**: Alert when company information is outdated
- **Team Data Accuracy**: Flag when team member data may be stale
- **Achievement Updates**: Notify when new achievements should be added
- **Content Performance**: Monitor which content sections engage users most

### Technical Monitoring
- **Query Performance**: Monitor database query response times
- **Cache Hit Rates**: Track caching effectiveness for about content
- **Content Load Times**: Monitor API response times for dynamic content
- **Error Rates**: Track failed content loads or database errors

### Business Monitoring
- **Lead Generation**: Track leads generated from about page engagement
- **Brand Perception**: Monitor how about content affects brand metrics
- **Competitive Position**: Compare about page effectiveness vs. competitors
- **Content ROI**: Measure business impact of about page content and updates
