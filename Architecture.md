# Architecture.md

# IEEE Computer Society Leading University Student Branch Chapter Website

**Document Type:** System Architecture & Engineering Architecture Contract  
**Audience:** Claude Code, developers, reviewers, and future chapter technical teams  
**Status:** Implementation baseline

---

# 1. Purpose

This document defines the system architecture for the IEEE Computer Society Leading University Student Branch Chapter Website.

The platform is not merely a marketing website or CMS. It is simultaneously:

1. A **public face** for the chapter.
2. A **permanent historical archive** of chapter activity and leadership.
3. A **member system** where profiles are generated from real contribution records.

The architecture must therefore prioritize:

- security
- historical integrity
- maintainability
- clear module boundaries
- accessibility
- performance
- predictable deployment
- committee handover
- approximately 1,000 initial users
- multi-year data retention

The PRD defines product requirements, `schema.md` defines the database contract, and `TechStack.md` defines the technology contract. This document defines how those pieces work together.

---

# 2. Architecture Decision Summary

Use a **modular monolith**.

Do not begin with microservices.

```text
                         INTERNET
                            |
                            v
                  +---------------------+
                  |       Vercel        |
                  |       Next.js       |
                  |                     |
                  | Public Website      |
                  | Member Area         |
                  | Admin Dashboard     |
                  +----------+----------+
                             |
                        HTTPS / REST
                             |
                             v
                  +---------------------+
                  |       NestJS        |
                  |   Modular Monolith  |
                  |                     |
                  | Auth / RBAC         |
                  | Members             |
                  | Organization        |
                  | Events              |
                  | Content             |
                  | Moderation          |
                  | Certificates        |
                  | Archive             |
                  | Applications        |
                  | Notifications       |
                  | Audit               |
                  +----------+----------+
                             |
                          Prisma
                             |
                             v
                  +---------------------+
                  | Neon PostgreSQL     |
                  | Source of Truth     |
                  +---------------------+

        Supabase Auth       Supabase Storage
        Resend              Sentry
```

Initial infrastructure does **not** include:

```text
Redis
Kafka
RabbitMQ
Elasticsearch
Kubernetes
Microservices
GraphQL
```

These are future options only when a concrete requirement justifies them.

---

# 3. Architectural Principles

## 3.1 PostgreSQL is the source of truth

All structured application data belongs in PostgreSQL.

The database is authoritative for:

- members
- membership status
- roles
- permissions
- sessions
- positions
- events
- registrations
- participation
- certificates
- projects
- achievements
- publications
- posts
- submissions
- applications
- partners
- history
- notifications
- audit records
- site configuration

The frontend must never become a second database.

---

## 3.2 Authentication and authorization are separate

Authentication answers:

> Who is this user?

Authorization answers:

> What may this user do?

```text
Supabase Auth
      |
      v
Authenticated Identity
      |
      v
Application Member
      |
      v
Roles
      |
      v
Permissions
      |
      v
Admin Scope
```

Do not use membership status as an authorization mechanism.

---

## 3.3 Historical data is first-class

The system must survive committee turnover.

A member may:

- hold multiple positions
- hold positions across multiple sessions
- participate in many events
- earn multiple certificates
- create multiple projects
- publish multiple publications
- become an alumnus
- retain a historical public profile

Never design around only the current committee.

---

## 3.4 Derived data stays derived

Examples:

```text
Current position
Event lifecycle status
Member journey
Registration status
Homepage statistics
Current executive committee
```

should be derived from authoritative records wherever practical.

Do not create manually maintained duplicate sources of truth.

---

## 3.5 Backend is the security boundary

Frontend restrictions are not security.

Every protected operation must be checked in NestJS.

```text
Request
  |
  v
Authentication
  |
  v
Permission
  |
  v
Scope
  |
  v
Business Rule
  |
  v
Database
```

---

## 3.6 Modular monolith before microservices

The backend is one deployable NestJS application with clear internal modules.

```text
NestJS
├── Identity & Access
├── Members
├── Organization
├── Events
├── Content
├── Moderation
├── Certificates
├── Archive
└── Platform
```

This provides strong separation without distributed-system complexity.

---

# 4. System Context

## 4.1 Visitor

Can:

- browse public content
- view events
- view members
- view profiles
- view history
- view achievements
- view projects
- view publications
- view gallery
- verify certificates
- submit contact messages
- submit join applications
- register for eligible events

## 4.2 Member

Can:

- log in
- edit permitted profile fields
- manage privacy settings
- submit content
- view submission status
- view own certificates
- view own participation
- view own contribution history

## 4.3 Department Admin

Can manage assigned content domains.

Examples:

```text
Events
Gallery
Posts
Projects
Achievements
Publications
Sponsors
Collaborations
History
```

Access must be data-driven.

## 4.4 Executive Admin

Can manage:

- members
- positions
- events
- participation
- certificates
- content
- applications
- chapter operations
- audit records according to permissions

## 4.5 Super Admin

Can additionally manage:

- roles
- permissions
- admin accounts
- site settings
- system configuration

---

# 5. High-Level Component Architecture

```text
+-----------------------------------------------------------+
|                       NEXT.JS                             |
|                                                           |
| Public Website                                             |
| Member Area                                                |
| Admin Dashboard                                            |
|                                                           |
| App Router                                                 |
| Server Components                                          |
| Client Components                                          |
| TanStack Query                                             |
| Zustand                                                    |
| React Hook Form + Zod                                      |
| shadcn/ui                                                  |
| Framer Motion                                              |
| Lenis                                                       |
| Three.js / R3F / Drei                                      |
+-----------------------------+-----------------------------+
                              |
                           REST/HTTPS
                              |
                              v
+-----------------------------------------------------------+
|                        NESTJS                             |
|                  MODULAR MONOLITH                         |
|                                                           |
| Identity & Access                                          |
| Members                                                    |
| Organization                                               |
| Events                                                     |
| Content                                                    |
| Moderation                                                 |
| Certificates                                               |
| Archive                                                    |
| Applications                                               |
| Notifications                                              |
| Platform                                                   |
+-----------------------------+-----------------------------+
                              |
                            Prisma
                              |
                              v
+-----------------------------------------------------------+
|                    NEON POSTGRESQL                        |
|                    SOURCE OF TRUTH                        |
+-----------------------------------------------------------+

External:
Supabase Auth
Supabase Storage
Resend
Sentry
```

---

# 6. Deployment Architecture

Recommended:

```text
                         GitHub
                            |
                 +----------+----------+
                 |                     |
                 v                     v
              Vercel            Railway/Render/
                 |               Fly.io
                 v                     |
              Next.js               NestJS
                 |                     |
                 +----------+----------+
                            |
                            v
                    Neon PostgreSQL

                    Supabase
                    +-- Auth
                    +-- Storage

                    Resend
                    +-- Email

                    Sentry
                    +-- Monitoring
```

The NestJS hosting provider may change without changing the application architecture.

---

# 7. Frontend Architecture

## 7.1 Next.js

Use the App Router.

Default rule:

> Prefer Server Components. Use Client Components only when interactivity, browser APIs, local state, animation, or client-side data management requires them.

Use:

- layouts
- route groups
- loading states
- error boundaries
- metadata
- `next/image`
- `next/font`
- static generation where appropriate
- server rendering for public content

---

# 8. Frontend Route Architecture

```text
app/
├── (public)/
│   ├── page.tsx
│   ├── about/
│   ├── events/
│   ├── members/
│   ├── team/
│   ├── alumni/
│   ├── gallery/
│   ├── achievements/
│   ├── innovations/
│   ├── publications/
│   ├── posts/
│   ├── history/
│   ├── sponsors/
│   ├── collaborations/
│   ├── contact/
│   ├── join/
│   └── verify/
│
├── (auth)/
│   └── login/
│
├── me/
│   ├── page.tsx
│   ├── submissions/
│   └── certificates/
│
└── dashboard/
    ├── page.tsx
    ├── members/
    ├── events/
    ├── submissions/
    ├── certificates/
    ├── publications/
    ├── projects/
    ├── achievements/
    ├── gallery/
    ├── sponsors/
    ├── history/
    ├── applications/
    ├── notifications/
    └── settings/
```

The route structure follows the PRD.

Member slugs are immutable once issued.

Event slugs include the year where required for recurring events.

---

# 9. Frontend Domain Structure

Use feature/domain organization.

```text
src/
├── app/
├── components/
│   ├── ui/
│   ├── shared/
│   ├── navigation/
│   └── sections/
│
├── features/
│   ├── auth/
│   ├── members/
│   ├── events/
│   ├── projects/
│   ├── achievements/
│   ├── publications/
│   ├── posts/
│   ├── certificates/
│   ├── gallery/
│   ├── applications/
│   └── submissions/
│
├── lib/
│   ├── api/
│   ├── auth/
│   ├── storage/
│   ├── validations/
│   └── utils/
│
├── hooks/
├── stores/
├── types/
└── styles/
```

Domain-specific UI should remain close to the feature that owns it.

---

# 10. Frontend State Architecture

Use explicit state ownership.

```text
                         STATE
                           |
          +----------------+----------------+
          |                |                |
          v                v                v
     Server State      Client/UI State   Form State
          |                |                |
          v                v                v
   TanStack Query        Zustand       React Hook Form
```

## TanStack Query

Owns:

- API responses
- server state
- caching
- mutations
- invalidation
- refetching

## Zustand

Owns:

- sidebar state
- modal state
- UI preferences
- temporary client workflows
- lightweight shared UI state

## Redux Toolkit

Optional.

Introduce only if client-side state becomes sufficiently complex that Redux's explicit reducer/action architecture provides clear value.

Do not use Redux and Zustand for the same state.

---

# 11. Frontend API Boundary

All application data access goes through the NestJS API.

```text
React Component
      |
      v
Feature Hook
      |
      v
TanStack Query
      |
      v
API Client
      |
      v
NestJS
```

Centralize API access:

```text
lib/api/
├── client.ts
├── members.ts
├── events.ts
├── projects.ts
├── achievements.ts
├── publications.ts
├── certificates.ts
└── submissions.ts
```

Do not scatter raw API URLs through components.

---

# 12. UI Architecture

Use:

```text
Tailwind CSS
shadcn/ui
Lucide icons
```

Create shared design tokens for:

- typography
- spacing
- colors
- radii
- shadows
- surfaces
- buttons
- inputs
- tables
- dialogs
- alerts
- badges

shadcn/ui is the component foundation, not a requirement to keep its default appearance.

---

# 13. Animation Architecture

Use Framer Motion for:

- page transitions
- section reveals
- card interactions
- modal transitions
- dashboard transitions
- micro-interactions

Avoid excessive animation.

All meaningful animation must respect:

```text
prefers-reduced-motion
```

Animation must never interfere with accessibility or content readability.

---

# 14. Lenis

Use Lenis selectively for public-facing smooth scrolling.

Do not force it onto:

- admin tables
- forms
- modal content
- nested scroll containers
- accessibility-sensitive interfaces

If Lenis creates usability problems, use normal browser scrolling.

---

# 15. Three.js

Recommended:

```text
Three.js
   |
React Three Fiber
   |
Drei
```

Use Three.js for:

- hero experiences
- chapter identity
- subtle technical/network scenes
- special interactive sections

Do not use it for ordinary UI.

Performance rules:

- lazy load 3D scenes
- optimize assets
- reduce draw calls
- avoid unnecessary high-poly models
- provide fallback visuals
- respect reduced motion
- never allow 3D to block critical content

---

# 16. Backend Architecture

NestJS is the backend framework.

Node.js is the runtime.

The backend is a modular monolith.

```text
src/
├── app.module.ts
│
├── auth/
├── access-control/
├── members/
├── organization/
├── events/
├── content/
├── submissions/
├── certificates/
├── archive/
├── applications/
├── notifications/
├── contact/
├── settings/
├── audit/
└── common/
```

---

# 17. Backend Module Map

## Identity & Access

```text
auth
access-control
roles
permissions
admin-scopes
```

Responsibilities:

- authentication integration
- role resolution
- permission resolution
- scope resolution
- authorization

## Members

Responsibilities:

- member profiles
- membership status
- privacy
- alumni
- permitted profile editing

## Organization

```text
sessions
teams
position-titles
positions
```

Responsibilities:

- executive sessions
- teams
- position titles
- historical positions

## Events

```text
events
event-categories
registrations
participations
speakers
```

Responsibilities:

- event lifecycle
- registration
- capacity
- participation
- attendance roles
- reports
- exports

## Content

```text
posts
projects
achievements
publications
```

Responsibilities:

- content
- authorship
- relationships
- publishing

## Moderation

```text
submissions
submission-status-history
reviews
```

Responsibilities:

- submission lifecycle
- review queue
- reviewer feedback
- approval
- rejection
- resubmission

## Certificates

Responsibilities:

- issuance
- bulk issuance
- verification
- QR verification
- revocation

## Archive

```text
gallery
partners
history
```

Responsibilities:

- gallery
- sponsors
- collaborations
- chapter timeline

## Platform

```text
applications
notifications
contact
settings
audit
```

---

# 18. NestJS Request Pipeline

Every request conceptually follows:

```text
HTTP Request
     |
     v
Middleware
     |
     v
Security Headers
     |
     v
Authentication
     |
     v
Authorization
     |
     +-- Role
     +-- Permission
     +-- Scope
     |
     v
Validation
     |
     v
Controller
     |
     v
Service
     |
     v
Prisma
     |
     v
PostgreSQL
```

Controllers remain thin.

---

# 19. Controller Rules

Controllers may:

- receive requests
- validate DTOs
- invoke services
- return response DTOs

Controllers must not:

- contain large business rules
- contain raw Prisma queries
- implement complex authorization directly
- duplicate service logic
- return raw database records blindly

Example:

```text
POST /events
      |
      v
EventsController
      |
      v
EventsService
      |
      v
Prisma
```

---

# 20. Service Rules

Services contain business logic.

Example:

```text
EventsService
├── create()
├── update()
├── publish()
├── archive()
├── register()
├── closeRegistration()
├── confirmParticipation()
├── bulkConfirmParticipation()
└── exportRegistrations()
```

---

# 21. Database Access

Prisma is the primary database access layer.

```text
Controller
    |
    v
Service
    |
    v
Prisma
    |
    v
PostgreSQL
```

Do not expose Prisma to frontend code.

Do not access PostgreSQL directly from the browser.

Repository abstractions may be introduced where they provide real value. Do not create empty repository wrappers merely for ceremony.

---

# 22. Database Architecture Contract

`schema.md` is authoritative for database structure.

It defines:

- tables
- relationships
- indexes
- constraints
- historical rules
- permissions
- RLS considerations
- soft deletion
- public/private data boundaries

This Architecture document defines how the database is consumed by the application.

If the two documents conflict about database structure:

> `schema.md` wins for database design.

---

# 23. Database Domains

```text
IDENTITY & ACCESS
    roles
    permissions
    user_roles
    role_permissions
    content_domains
    admin_scopes

MEMBERS
    members
    member_links
    membership statuses
    membership history
    privacy

ORGANIZATION
    sessions
    teams
    position titles
    positions

EVENTS
    events
    categories
    registration configuration
    registrations
    participation
    speakers

CONTENT
    posts
    projects
    achievements
    publications
    authors
    tags

MODERATION
    submissions
    submission status history

CERTIFICATES
    certificates

ARCHIVE
    gallery
    partners
    history

PLATFORM
    applications
    notifications
    settings
    navigation
    contact
    audit
```

---

# 24. Authentication Architecture

Supabase Auth handles authentication.

Application profile data belongs in the application database.

```text
Supabase Auth
      |
      v
Authenticated Identity
      |
      v
members.user_id
      |
      v
Application Member
```

Do not store passwords in application tables.

---

# 25. Authorization Architecture

Use permission-based authorization.

```text
Authenticated User
       |
       v
Application User
       |
       v
Roles
       |
       v
Permissions
       |
       v
Admin Scope
       |
       v
Requested Resource
```

For Department Admin:

```text
User
 |
 +-- role = DEPARTMENT_ADMIN
 |
 +-- permission = event.update
 |
 +-- scope = EVENTS
 |
 +-- requested event
 |
 +-- allow/deny
```

Never hardcode individual people or emails into authorization logic.

---

# 26. Public vs Private Data

Public profile responses may include:

```text
name
photo
position
journey
achievements
projects
publications
approved posts
permitted social links
```

Private fields include:

```text
email
phone
internal member ID
administrative notes
application data
```

Private fields must never be sent to the browser and hidden with CSS.

---

# 27. Event Architecture

Event lifecycle is date-driven.

```text
Draft
  |
  v
Published
  |
  v
Registration
  |
  +-- Coming Soon
  +-- Open
  +-- Full
  +-- Closed
  |
  v
Event Occurs
  |
  v
Participation Confirmed
  |
  v
Completed
```

Event lifecycle status must be derived from `start_at` and `end_at`.

Do not manually maintain `UPCOMING`, `ONGOING`, `COMPLETED` as authoritative state.

---

# 28. Registration vs Participation

These are separate concepts.

```text
Registration
=
"I registered."

Participation
=
"An admin confirmed that I participated."
```

```text
events
  |
  +-- event_registrations
  |
  +-- event_participations
          |
          +-- role
          +-- confirmed_by
          +-- confirmed_at
```

Participation is the source for:

- member journey
- contribution history
- certificate eligibility

Registration must not automatically become participation.

---

# 29. Member Journey Architecture

The member journey is derived from real records.

Sources:

```text
positions
event_participations
achievements
certificates
```

Conceptually:

```text
Positions
     |
Participation
     |
Achievements
     |
Certificates
     |
     v
Chronological Journey
```

Do not store a manually maintained journey string or array as the source of truth.

---

# 30. Position Architecture

Positions are historical records.

```text
Member
  |
  v
Position
  +-- Position Title
  +-- Team
  +-- Session
  +-- Start Date
  +-- End Date
```

A member may hold:

- multiple positions
- simultaneous positions
- positions across multiple sessions

Ending a position never deletes it.

---

# 31. Content Architecture

Member-contributed content includes:

```text
Posts
Projects / Innovations
Achievements
Publications
```

These should use a shared moderation architecture.

Do not build four unrelated moderation systems.

---

# 32. Submission Workflow

Canonical workflow:

```text
Member
  |
  v
Draft
  |
  v
Submitted
  |
  v
Under Review
  |
  +--------------+
  |              |
  v              v
Approved       Returned
  |              |
  v              v
Published       Edit
                 |
                 v
              Resubmit
```

Additional states:

```text
Rejected
Archived
```

Returned and rejected submissions require reviewer feedback.

Every important state transition is auditable.

---

# 33. Moderation Architecture

One review queue should handle:

```text
Posts
Projects
Achievements
Publications
```

The dashboard can filter by content type, but workflow behavior remains consistent.

---

# 34. Certificate Architecture

Certificates are permanent verification records.

```text
Participation / Achievement
          |
          v
Certificate
          |
          +-- Recipient
          +-- Title
          +-- Type
          +-- Event / Achievement
          +-- Issue Date
          +-- Issuer
          +-- Verification Code
          +-- File
```

Verification:

```text
/verify
   |
   v
Verification Code
   |
   v
Certificate
   |
   +-- Valid
   +-- Revoked
   +-- Invalid
```

Revoked certificates must return an explicit revoked result, not a 404.

Verification codes must be non-guessable.

Verification must be rate limited.

---

# 35. File Storage Architecture

Files are stored outside PostgreSQL.

```text
Application
    |
    +-- metadata --> PostgreSQL
    |
    +-- binary ----> Supabase Storage
```

Storage includes:

- member photos
- event banners
- gallery images
- achievement proofs
- publication PDFs
- certificate PDFs
- history images

The database stores references such as:

```text
storage_path
file_url
mime_type
file_size
```

Private files must use protected/signed access where appropriate.

---

# 36. File Upload Security

Validate:

- file type
- MIME type
- file size
- ownership
- authorization
- destination

Do not trust client-provided MIME types or filenames blindly.

Images should be processed to avoid exposing unwanted EXIF location data.

---

# 37. Gallery Architecture

```text
Year
  |
  v
Album
  |
  +-- Image
  +-- Image
  +-- Image
  +-- Video Embed
```

An album may optionally reference an event.

Do not duplicate event metadata unnecessarily.

---

# 38. History Architecture

The history page combines:

- sessions
- major events
- awards
- publications
- projects
- explicit milestone entries

History entries should reference existing records where possible rather than duplicating them.

The timeline must remain understandable without JavaScript animation.

---

# 39. Sponsor and Collaboration Architecture

Use a shared partner model with type classification:

```text
Industry
Community
Academic
Technical
```

Partners are historical records.

Past partners are archived rather than casually deleted.

---

# 40. Join Application Architecture

```text
Visitor
   |
   v
/join
   |
   v
Application
   |
   v
Submitted
   |
   v
Under Review
   |
   +--------------+
   |              |
   v              v
Approved        Rejected
   |
   v
Member Account
   |
   v
Invite / Set Password
```

Rejected applications remain retained for chapter records.

Approval must be auditable.

---

# 41. Application-to-Member Transition

Approval should conceptually perform:

```text
Application
    |
    v
Create / associate member
    |
    v
Create / invite auth identity
    |
    v
Assign initial role
    |
    v
Set membership status
    |
    v
Create audit record
    |
    v
Send notification/email
```

Use a transaction where multiple database operations must succeed together.

---

# 42. Notification Architecture

Domain services should call a notification abstraction rather than sending email directly.

```text
Domain Service
     |
     v
Notification Service
     |
     +-- In-app notification
     |
     +-- Email notification
```

Examples:

```text
Submission approved
Submission returned
Submission rejected
Application approved
Application rejected
Event registration
Certificate issued
Certificate revoked
```

---

# 43. Email Architecture

Use Resend through an abstraction:

```text
Application
    |
    v
EmailService
    |
    v
Resend
```

Templates should be centralized.

Do not scatter provider-specific calls throughout modules.

---

# 44. Audit Architecture

Important administrative actions must create audit records.

Audit information:

```text
actor
action
entity_type
entity_id
before
after
timestamp
```

Examples:

```text
content published
content archived
content restored
role assigned
permission changed
position assigned
member status changed
certificate issued
certificate revoked
submission reviewed
application approved
```

Audit history is append-oriented.

---

# 45. Soft Delete and Archive

Normal admin deletion should generally be an archive/soft-delete operation for historical/content entities.

Use:

```text
deleted_at
```

where appropriate.

Hard deletion is:

- Super Admin only
- exceptional
- audited
- never the normal workflow

Do not add soft deletion mechanically to every table if it has no semantic value.

---

# 46. API Architecture

Use REST.

Base path:

```text
/api/v1
```

Examples:

```text
GET    /api/v1/events
GET    /api/v1/events/:id
POST   /api/v1/events
PATCH  /api/v1/events/:id
DELETE /api/v1/events/:id

GET    /api/v1/members
GET    /api/v1/members/:slug

POST   /api/v1/events/:id/registrations
POST   /api/v1/events/:id/participations

GET    /api/v1/certificates/:code
POST   /api/v1/certificates
POST   /api/v1/certificates/:id/revoke
```

Use appropriate HTTP methods and status codes.

---

# 47. DTO Architecture

Use request DTOs for input.

Examples:

```text
CreateEventDto
UpdateEventDto
CreateProjectDto
SubmitApplicationDto
ReviewSubmissionDto
UpdateMemberProfileDto
```

Validation happens before service logic.

Use response DTOs for output.

Do not return raw Prisma objects from public APIs.

---

# 48. Error Architecture

Use centralized error handling.

Expected classes:

```text
400 Validation Error
401 Unauthenticated
403 Forbidden
404 Not Found
409 Conflict
422 Business Rule Violation
429 Rate Limited
500 Internal Error
```

Do not expose stack traces in production.

Use stable application error codes where useful:

```text
EVENT_CAPACITY_REACHED
CERTIFICATE_ALREADY_REVOKED
INSUFFICIENT_PERMISSION
RESOURCE_OUTSIDE_ADMIN_SCOPE
```

---

# 49. Security Architecture

Security layers:

```text
HTTPS
  |
  v
Security Headers
  |
  v
CORS
  |
  v
Rate Limiting
  |
  v
Authentication
  |
  v
Authorization
  |
  v
Validation
  |
  v
Business Rules
  |
  v
Database Constraints
```

Security is defense in depth.

---

# 50. Rate Limiting

Rate-limit at minimum:

```text
Login/auth flows
Event registration
Contact form
Join application
Certificate verification
Public search where necessary
```

Redis is not required for initial single-instance rate limiting.

A shared store can be introduced if multi-instance deployment later requires it.

---

# 51. Authentication Session Security

Use Supabase Auth's supported authentication/session model.

Do not implement custom authentication protocols unnecessarily.

For cookie-based integrations:

- use secure cookies
- use appropriate HTTP-only configuration
- use appropriate SameSite settings
- protect state-changing operations against CSRF where applicable

---

# 52. Environment and Secrets

Secrets must never be committed.

Examples:

```text
DATABASE_URL
DIRECT_DATABASE_URL
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
RESEND_API_KEY
SENTRY_DSN
```

Only browser-safe variables may use:

```text
NEXT_PUBLIC_
```

The Supabase service-role key must never reach the browser.

---

# 53. Transactions

Use transactions for operations that must succeed or fail as a unit.

Examples:

### Application approval

```text
Create/associate member
+
Set membership
+
Assign role
+
Audit
```

### Bulk certificate issuance

```text
Validate participants
+
Create certificates
+
Audit
```

### Moderation state change

```text
Update content
+
Update submission state
+
Record review
+
Create notification
+
Audit
```

---

# 54. Event Capacity and Concurrency

Capacity must be enforced safely.

Avoid unsafe logic such as:

```text
count registrations
if count < capacity
    insert
```

as two unrelated operations.

Concurrent registrations must not accidentally exceed capacity.

Use transaction/constraint-aware logic.

---

# 55. Caching Architecture

Do not introduce Redis initially.

First use:

```text
Next.js caching
HTTP caching
TanStack Query caching
PostgreSQL indexes
Database views/materialized strategies where justified
Application-level caching
```

Good cache candidates:

```text
Homepage statistics
Public navigation
Site settings
Published event lists
Public content lists
```

---

# 56. Homepage Statistics

The homepage must not execute many independent aggregate queries on every visit.

Use a statistics service/view/cache strategy.

```text
PostgreSQL
    |
    v
Statistics Service
    |
    v
Cached / computed result
    |
    v
Homepage
```

Statistics are derived from the database.

They must not be hardcoded.

---

# 57. Search Architecture

Start with PostgreSQL.

Use:

```text
B-tree indexes
ILIKE
PostgreSQL full-text search
pg_trgm where useful
```

Search targets:

```text
Members
Events
Projects
Publications
Posts
Achievements
```

Do not introduce Elasticsearch/OpenSearch without a demonstrated requirement.

---

# 58. Pagination

Admin lists must support:

```text
Search
Filter
Sort
Pagination
```

Public archive lists should paginate when datasets grow.

Use stable ordering.

Examples:

```text
created_at DESC
id DESC
```

Do not load entire tables into the browser.

---

# 59. SEO Architecture

Public pages use Next.js SEO capabilities:

```text
Metadata
Open Graph
Canonical URLs
Sitemap
Robots
Structured Data
```

Useful structured data:

```text
Organization
Person
Event
Article
```

Admin pages must not be indexed.

---

# 60. Accessibility Architecture

Target WCAG 2.1 AA.

Requirements:

- semantic HTML
- keyboard navigation
- focus management
- accessible dialogs
- labels
- alt text
- sufficient contrast
- screen-reader support
- reduced motion
- accessible tables
- accessible validation errors

Animation must never become an accessibility requirement.

---

# 61. Performance Architecture

Public performance target:

```text
LCP < 2.5s
```

Priorities:

```text
Server rendering
Static generation where appropriate
Optimized images
next/image
Lazy loading
Small client bundles
Selective animation
Lazy-loaded 3D
Efficient API calls
Database indexes
Caching
```

Three.js and other heavy packages must not be loaded globally without reason.

---

# 62. Mobile Architecture

Responsive web is the v1 target.

Support:

```text
Mobile
Tablet
Desktop
```

Mobile is the primary traffic assumption.

Do not build a separate native mobile application for v1.

---

# 63. Observability

Use structured logging and Sentry.

Useful log fields:

```text
request_id
user_id where appropriate
route
method
status_code
latency
error_code
deployment_version
```

Never log:

```text
passwords
tokens
private keys
sensitive personal data
```

---

# 64. Background Jobs

Background jobs are not required initially.

Potential future jobs:

```text
Bulk email
Certificate generation
Image processing
Notification delivery
Scheduled reminders
Report generation
Statistics recomputation
```

If justified later:

```text
NestJS
   |
   v
BullMQ
   |
   v
Redis
   |
   v
Worker
```

Do not build this before the need exists.

---

# 65. Redis Decision

Redis is explicitly **not required initially**.

At approximately 1,000 users, the initial architecture should use:

```text
PostgreSQL
+
Next.js caching
+
TanStack Query
+
application caching
```

Redis may later be introduced for:

- distributed caching
- shared rate limiting
- BullMQ
- distributed locks
- high-volume ephemeral state

Every Redis introduction must have a concrete requirement.

---

# 66. Why Not Microservices

The project does not currently require:

- independent service deployment
- independent scaling
- multiple engineering teams
- distributed processing
- service-specific ownership

Microservices would add:

- network failure modes
- distributed transactions
- deployment complexity
- observability complexity
- duplicated infrastructure

A modular monolith is the correct initial architecture.

---

# 67. Why Not GraphQL Initially

The application has clear resource boundaries.

REST is sufficient for:

```text
Members
Events
Projects
Achievements
Publications
Certificates
Applications
Submissions
```

GraphQL can be considered later only if real client requirements justify it.

---

# 68. Why Not Elasticsearch Initially

The expected scale does not justify a dedicated search cluster.

PostgreSQL is sufficient initially.

A dedicated search engine should only be introduced if:

- search becomes a major product capability
- data volume grows substantially
- complex relevance ranking is required
- PostgreSQL demonstrably becomes insufficient

---

# 69. Why PostgreSQL

The domain is heavily relational.

Important relationships include:

```text
Member → Positions
Member → Participation
Member → Achievements
Member → Certificates
Member → Projects
Member → Publications

Event → Registrations
Event → Participation

Project → Members
Publication → Authors

Role → Permissions
User → Admin Scopes
```

PostgreSQL is therefore the appropriate source of truth.

---

# 70. Dependency Policy

Before adding a dependency ask:

1. What problem does it solve?
2. Is that problem already solved?
3. Does it introduce another source of truth?
4. Does it increase bundle size?
5. Does it add operational complexity?
6. Is it actively maintained?
7. Is it required now?

Prefer a small, well-understood dependency set.

---

# 71. Technology Map

## Frontend

```text
Next.js
React
TypeScript
Tailwind CSS
shadcn/ui
Framer Motion
Lenis
Three.js
React Three Fiber
Drei
Zustand
TanStack Query
React Hook Form
Zod
Lucide React
```

## Backend

```text
Node.js
NestJS
TypeScript
REST
Prisma
PostgreSQL
Neon
Swagger/OpenAPI
class-validator
class-transformer
@nestjs/config
@nestjs/throttler
Helmet
```

## Platform

```text
Supabase Auth
Supabase Storage
Resend
Sentry
GitHub
Vercel
Railway / Render / Fly.io
```

---

# 72. Admin Dashboard Architecture

The admin dashboard is a protected area of the Next.js application.

```text
/dashboard
    |
    v
Permission-aware Navigation
    |
    v
Feature Modules
    |
    +-- Members
    +-- Events
    +-- Submissions
    +-- Certificates
    +-- Publications
    +-- Projects
    +-- Achievements
    +-- Gallery
    +-- Applications
    +-- History
    +-- Settings
```

Backend authorization remains mandatory.

---

# 73. Admin UX

The admin dashboard must be usable by non-technical committee members.

Avoid:

- raw JSON
- database terminology
- exposed foreign keys
- developer-only controls
- cryptic errors

Use:

- forms
- searchable tables
- filters
- status badges
- confirmation dialogs
- clear validation errors
- restore actions
- understandable activity history

---

# 74. Data Integrity Architecture

Integrity exists at multiple layers:

```text
Frontend Validation
       |
       v
Backend DTO Validation
       |
       v
Business Rules
       |
       v
Database Constraints
```

Database should enforce:

- uniqueness
- foreign keys
- required relationships
- appropriate check constraints

Backend should enforce:

- authorization
- scope
- workflows
- business rules

---

# 75. Referential Integrity

Use explicit foreign keys.

Choose delete behavior deliberately:

```text
RESTRICT
SET NULL
CASCADE
```

Do not use `CASCADE` blindly on historical records.

Deleting a lookup value such as a position title must not erase historical positions.

---

# 76. URL Stability

Public resources should have stable URLs.

Examples:

```text
/members/john-doe
/events/ai-ml-workshop-2026
/posts/research-summary-2026
/verify/8J4K...
```

Changing a display name must not automatically change a member slug.

Archived resources should remain reachable whenever possible.

---

# 77. Public Profile Architecture

A member profile is generated from authoritative records.

```text
Member
 ├── Profile
 ├── Positions
 ├── Participation
 ├── Achievements
 ├── Certificates
 ├── Projects
 ├── Publications
 └── Posts
        |
        v
   Public Profile
```

This keeps the profile synchronized with real chapter activity.

---

# 78. Session Architecture

Sessions are first-class entities.

Examples:

```text
2024-2025
2025-2026
2026-2027
```

They group:

- positions
- committees
- historical leadership
- alumni information
- chapter history

Do not encode session only as arbitrary free text.

---

# 79. Permission Architecture

Use granular permission codes.

Examples:

```text
member.read
member.update
member.manage

event.read
event.create
event.update
event.publish
event.archive
event.participation.manage

project.create
project.review
project.publish

achievement.create
achievement.review
achievement.publish

publication.create
publication.review
publication.publish

certificate.issue
certificate.revoke

application.read
application.review

settings.manage
audit.read
admin.manage
```

Roles map to permissions.

Department Admin scopes further restrict domain access.

---

# 80. Content Domain Architecture

Department Admin access is represented in database data.

```text
User
  |
  v
Admin Scope
  |
  v
Content Domain
  |
  v
Permission
```

Examples:

```text
Media Admin → GALLERY
Research Admin → PUBLICATIONS
Events Admin → EVENTS
```

Do not hardcode specific administrators.

---

# 81. Testing Architecture

## Unit tests

Test:

- business rules
- services
- permission checks
- scope checks
- event status
- registration capacity
- certificate verification
- submission transitions

## Integration tests

Test:

```text
NestJS
+
Prisma
+
PostgreSQL
```

## E2E tests

Test critical workflows:

```text
Login
→ Dashboard
→ Create Event
→ Publish
→ Register
→ Confirm Participation
→ Issue Certificate
→ Verify Certificate
```

---

# 82. Critical Test Scenarios

## Authorization

```text
Member cannot access dashboard
Department Admin cannot access outside scope
Executive Admin cannot manage Super Admin
Super Admin can manage roles
```

## Events

```text
Capacity cannot be exceeded
Registration closes correctly
Participation is separate
Status derives from dates
```

## Members

```text
Private fields never reach public API
Member cannot self-edit protected fields
Position history remains after ending
Alumni URL remains valid
```

## Certificates

```text
Verification code is non-guessable
Valid certificate verifies
Revoked certificate returns revoked
Invalid code returns invalid
Verification is rate-limited
```

## Moderation

```text
Draft → Submitted
Submitted → Review
Review → Approved
Review → Returned
Returned → Resubmitted
Rejected remains visible to author
```

---

# 83. CI/CD Architecture

Pull request pipeline:

```text
GitHub PR
   |
   +-- Install
   +-- Lint
   +-- Type Check
   +-- Unit Tests
   +-- Integration/E2E where configured
   +-- Prisma Validation
   +-- Build
```

Required checks must pass before merge.

---

# 84. Migration Architecture

All database changes use migrations.

```text
Modify Prisma Schema
       |
       v
Create Migration
       |
       v
Review
       |
       v
Test from Empty DB
       |
       v
Apply to Environment
```

Never bypass migration history with undocumented manual schema changes.

---

# 85. Seed Architecture

Seed stable system data.

Examples:

```text
Roles
Permissions
Content Domains
Membership Statuses
Event Categories
Position Titles
Participation Roles
Project Categories
Achievement Categories
Publication Types
Default Site Settings
```

Seeds should be deterministic.

Do not seed fake production members.

---

# 86. Backup Architecture

The PRD requires automated daily backups and a documented restore procedure.

Deployment operations must include:

```text
Production Database
       |
       v
Automated Backup
       |
       v
Retention
       |
       v
Restore Procedure
```

A backup strategy is incomplete until restoration is tested.

---

# 87. Ownership and Handover Architecture

Because this is a permanent chapter archive, infrastructure must be owned by chapter-controlled accounts.

Document ownership for:

```text
Domain
GitHub
Vercel
NestJS hosting
Neon
Supabase
Resend
Sentry
Environment secrets
Backups
```

Do not tie the permanent system to one graduating student's personal account.

---

# 88. Environment Architecture

Use:

```text
Development
Staging
Production
```

At minimum, production credentials must be isolated from development.

Development must never accidentally point to production.

---

# 89. Architecture Boundaries

## Next.js owns

```text
Rendering
Routing
UI
UX
Animation
SEO
Browser interaction
Client state
Form UX
```

## NestJS owns

```text
Business logic
Authentication integration
Authorization
RBAC
Domain workflows
Validation
API contracts
Database access
Transactions
Audit
Notification orchestration
```

## PostgreSQL owns

```text
Persistent state
Relationships
Constraints
Indexes
Transactions
Historical records
```

## Supabase Auth owns

```text
Authentication identity
Supported session/auth mechanisms
```

## Supabase Storage owns

```text
Binary files and media
```

---

# 90. Forbidden Architectural Shortcuts

Claude Code must not:

1. Put business logic in React components.
2. Put business logic in NestJS controllers.
3. Query PostgreSQL directly from the browser.
4. Expose Prisma to the browser.
5. Store passwords in application tables.
6. Use frontend hiding as authorization.
7. Hardcode admin emails.
8. Store current position directly on members.
9. Merge registration and participation.
10. Store the member journey as manually maintained text.
11. Store media binaries in PostgreSQL.
12. Delete historical data through normal admin deletion.
13. Bypass Prisma migrations.
14. Add Redis without a concrete requirement.
15. Create microservices without a concrete requirement.
16. Introduce Elasticsearch without demonstrated need.
17. Use Three.js for ordinary UI.
18. Make Lenis mandatory on every page.
19. Duplicate server state unnecessarily in Zustand/Redux.
20. Return raw Prisma objects from public APIs.
21. Expose private fields and hide them with CSS.
22. Build separate moderation systems for each content type.
23. Hardcode position display ordering in frontend code.
24. Hardcode event categories in frontend code.
25. Use JSONB as a substitute for relational modeling.
26. Introduce infrastructure for hypothetical future scale.

---

# 91. Architecture Change Protocol

When a requested feature conflicts with this architecture:

1. Identify the conflict.
2. Identify the affected boundary.
3. Check `PRD.md`.
4. Check `schema.md`.
5. Check `TechStack.md`.
6. Determine whether the existing architecture already supports the requirement.
7. Prefer the smallest change that preserves the architecture.
8. Do not weaken security or historical integrity.
9. If a structural change is required, document the architectural decision before implementation.

Do not silently make destructive architectural changes.

---

# 92. Development Phases

The architecture supports the PRD's phased build plan.

## Phase 0 — Foundations

```text
Repository
Next.js foundation
NestJS foundation
Design system
Database schema
Prisma
Authentication
RBAC
Permissions
Admin scopes
Audit
Admin shell
```

Gate:

```text
Super Admin can log in
Super Admin can create restricted admin
Member cannot access dashboard
Database migrates from zero
```

## Phase 1 — Public Site

```text
Home
About
Contact
Join
Applications
Sponsors
Collaborations
Settings
Navigation
Footer
```

## Phase 2 — Events

```text
Event CRUD
Categories
Filters
Registration
Capacity
CSV export
Participation
```

## Phase 3 — Members

```text
Member CRUD
Directory
Profiles
Positions
Sessions
Journey
Privacy
Alumni
```

## Phase 4 — Certificates

```text
Issuance
Bulk issuance
Revocation
Verification
QR
Member certificates
```

## Phase 5 — Member Content

```text
Submission workflow
Posts
Projects
Achievements
Publications
Notifications
Review queue
```

## Phase 6 — Archive & Polish

```text
Gallery
History
Public archive filters
SEO
Dark mode
Backups
Documentation
```

Do not implement all phases simultaneously.

---

# 93. Phase Isolation Rule

Claude Code must respect phase boundaries.

When working on one phase:

- implement only the required scope
- avoid speculative features
- do not refactor unrelated modules unnecessarily
- do not introduce infrastructure for future phases unless required
- preserve interfaces needed by later phases
- update documentation when an approved architectural decision changes

Each phase must produce working software.

---

# 94. Architecture Definition of Done

## Frontend

- Next.js App Router established.
- Server Components used by default.
- Client Components used intentionally.
- shadcn/ui shared component foundation established.
- Tailwind design tokens centralized.
- Framer Motion used selectively.
- Lenis used selectively.
- Three.js lazy-loaded where appropriate.
- TanStack Query owns server state.
- Zustand owns lightweight client state.
- React Hook Form + Zod handle forms.

## Backend

- NestJS modular monolith established.
- Controllers remain thin.
- Services contain business logic.
- DTO validation enabled.
- Swagger/OpenAPI available.
- RBAC enforced server-side.
- Department Admin scopes are data-driven.
- Centralized error handling exists.
- Rate limiting exists for high-risk endpoints.

## Database

- PostgreSQL/Neon is the source of truth.
- Prisma migrations work from zero.
- Foreign keys and indexes exist.
- Historical data is preserved.
- Positions are historical.
- Registration and participation are separate.
- Journey is derived.
- Certificate verification is secure.
- Public/private API boundaries are enforced.

## Security

- Supabase Auth integrated.
- Service-role secrets never reach browser.
- Protected operations require server authorization.
- Private files are protected.
- Rate limiting is active.
- Audit logging covers important administrative actions.

## Operations

- Deployment is reproducible.
- Daily backup strategy exists.
- Restore procedure is documented and tested.
- Monitoring is configured for production.
- CI runs lint/type/test/build checks.
- Chapter-controlled ownership is documented.

---

# 95. Final Architecture Contract for Claude Code

Claude Code must treat this document as the **system architecture contract**.

The documentation hierarchy is:

```text
PRD.md
   |
   +-- Product requirements
   |
   v
Architecture.md
   |
   +-- System boundaries
   +-- Responsibilities
   +-- Communication
   +-- Security architecture
   +-- Deployment architecture
   |
   v
TechStack.md
   |
   +-- Technology choices
   +-- Package/tool constraints
   |
   v
schema.md
   |
   +-- Database structure
   +-- Relationships
   +-- Constraints
   +-- Data integrity
```

Before implementing any feature:

1. Read the relevant PRD requirements.
2. Read this Architecture document.
3. Read the relevant TechStack section.
4. Read the relevant schema section.
5. Inspect the existing code.
6. Follow established module boundaries.
7. Implement only the requested phase scope.
8. Preserve security and historical integrity.
9. Test the affected boundary.
10. Update documentation if an approved architecture decision changes.

The goal is not merely to make the current UI work.

The goal is to build a secure, maintainable, historically correct platform that can be handed from one IEEE Computer Society Leading University Student Branch committee to the next without losing its data, architecture, or institutional memory.
