# WELLNEST — MASTER PROJECT SPECIFICATION
**Version:** 1.0.0  
**Project Status:** Initial Development  
**Product Category:** Healthcare & Wellness  
**Hackathon:** STEM2Connect AI Hackathon 2026  
**Primary Track:** Healthcare  
**Development Agent:** OpenCode

**Tagline: Feel better. Live better.**

---

# 1. PROJECT OVERVIEW

## 1.1 Introduction

WellNest is a global, AI-powered healthcare and wellness web platform designed for the general population.

Its purpose is to make everyday wellness information, self-care resources, personal wellness tracking, and AI-assisted health education accessible to everyone.

WellNest will combine educational resources, interactive wellness tools, personal progress tracking, and an AI-powered wellness assistant in one unified platform.

It is not intended to replace hospitals, doctors, therapists, or other qualified healthcare professionals.

## 1.2 Mission

Make everyday wellness information and self-care tools accessible, understandable, and useful to everyone.

## 1.3 Vision

Build a trustworthy global digital wellness ecosystem where individuals can learn about their health, develop healthier habits, understand their wellbeing, and access reliable educational resources.

## 1.4 Core Principles

1. Accessibility: The platform should be easy to use for people of different ages and backgrounds.
2. Reliability: Health information must be evidence-informed and appropriately sourced.
3. Privacy: Personal wellness information must be protected.
4. Simplicity: The interface should be intuitive and avoid unnecessary complexity.
5. Safety: AI must never pretend to replace medical professionals.
6. Inclusivity: The platform should be accessible to a global audience.
7. Transparency: Users must understand how AI and their personal information are used.

---

# 2. TARGET AUDIENCE

WellNest is designed for the general population, regardless of country, profession, age group, or background.

Potential user groups include:

- Young adults interested in healthier lifestyles.
- Working adults managing everyday wellbeing.
- Older adults seeking accessible health education.
- Families interested in general wellness.
- Individuals interested in preventive healthcare.
- People looking for self-care and stress-management resources.

The platform will initially support English.

The architecture must support future multilingual expansion.

---

# 3. PRODUCT FEATURES AND MODULES

## 3.1 Public Website

Create a professional public-facing website.

Required pages:

- Home
- About
- Explore
- Health Library
- Contact
- Sign In
- Sign Up

The homepage must communicate WellNest's mission, explain its features, introduce WellNest AI, and encourage visitors to explore the platform.

Public educational content must be accessible without requiring registration.

## 3.2 Personal Wellness Dashboard

Create a personalized dashboard for authenticated users.

Dashboard components:

- Personalized welcome message.
- Daily wellness overview.
- Mood check-in.
- Habit completion summary.
- Quick access to self-care exercises.
- WellNest AI access.
- Recent activity.
- Weekly progress overview.

The dashboard must be responsive and display real user data rather than fabricated statistics.

## 3.3 WellNest AI

WellNest AI is the primary artificial intelligence feature.

It will be an AI-powered wellness education assistant that provides understandable, responsible, and useful general health information.

### Capabilities

- Answer general health education questions.
- Explain common medical terminology.
- Explain general wellness practices.
- Provide educational information about nutrition, sleep, exercise, and wellbeing.
- Suggest appropriate self-care resources.
- Help users discover relevant Health Library articles.
- Explain general preventive healthcare practices.
- Provide supportive, non-clinical wellness guidance.
- Recognize potentially urgent situations and direct users toward appropriate emergency or professional services.

### AI Safety Requirements

WellNest AI must never:

- Diagnose diseases.
- Prescribe medications.
- Recommend personalized medication dosages.
- Claim that a person is medically healthy or unhealthy.
- Replace a qualified doctor or healthcare professional.
- Present uncertain medical information as established fact.
- Fabricate medical references or scientific research.
- Encourage users to ignore professional medical advice.

For potentially urgent medical situations, the system must prioritize appropriate emergency guidance rather than continuing an ordinary wellness conversation.

For mental health crisis language, respond supportively, avoid judgment, and direct users toward appropriate crisis or emergency resources.

### AI Implementation

- Use a server-side AI integration.
- Initially use Groq API.
- Keep API credentials exclusively in backend environment variables.
- Implement request validation and rate limiting.
- Handle API errors and timeouts gracefully.
- Maintain safe system instructions.
- Clearly disclose that responses are AI-generated.
- Provide an option to delete conversation history.

AI conversation retention must be minimized and clearly disclosed.

## 3.4 Mood Tracker

Allow users to record their daily mood.

Features:

- Daily mood check-in.
- Simple visual mood selection.
- Optional personal notes.
- Mood history.
- Weekly and monthly mood trends.
- Calendar-based history.

Mood tracking is a self-reflection tool, not a mental health diagnostic system.

Users must be able to delete their mood records.

## 3.5 Healthy Habits

Allow users to create and track everyday wellness habits.

Initial categories:

- Hydration.
- Sleep routine.
- Physical activity.
- Mindfulness.
- Personal wellness goals.

Features:

- Create or select habits.
- Set personal goals.
- Record daily completion.
- View completion history.
- Display progress.
- Edit or remove habits.

Do not enforce universal medical targets. Goals must remain user-defined or appropriately contextualized.

## 3.6 Self-Care Center

Create an interactive collection of self-care resources.

Initial activities:

- Guided breathing exercises.
- Short relaxation exercises.
- Mindfulness activities.
- General stress-management education.
- Healthy routine suggestions.

Activities should have simple instructions and accessible interfaces.

Any timers or interactive exercises must function correctly.

## 3.7 Health Library

Create a searchable health education library.

Initial categories:

- General health education.
- Nutrition.
- Sleep.
- Physical wellbeing.
- Mental wellbeing.
- Preventive healthcare.

Requirements:

- Search functionality.
- Category filtering.
- Article details.
- Reading-friendly layouts.
- Source attribution.
- Publication or review dates.
- Appropriate medical disclaimers.

Health content must come from credible sources such as recognized public health organizations, government health agencies, and established medical institutions.

Do not invent medical sources or publish unverified health claims.

The application must distinguish educational information from individualized medical advice.

## 3.8 Progress Analytics

Provide users with a visual overview of their personal wellness activity.

Features:

- Mood trends.
- Habit completion statistics.
- Personal activity history.
- Weekly summaries.
- Monthly summaries.

Use clear charts and visualizations.

Do not make clinical conclusions from behavioral or mood data.

## 3.9 User Profile and Preferences

Allow authenticated users to:

- View and edit basic profile information.
- Set preferences.
- Select language preferences.
- Manage account settings.
- Review privacy settings.
- Delete their account.
- Request personal data export.

Collect only information necessary for the features being used.

---

# 4. USER EXPERIENCE AND USER JOURNEY

The expected user journey:

1. User visits WellNest.
2. User explores the public website.
3. User can browse public Health Library resources.
4. User creates an account or signs in.
5. User completes optional onboarding.
6. User enters the personalized dashboard.
7. User accesses wellness features.
8. User records moods and habits.
9. User uses WellNest AI.
10. User reviews personal progress.

### Guest Access

Guests should be able to:

- Browse the public website.
- Read public Health Library articles.
- Explore available self-care resources.
- Access a limited AI demonstration without saving personal information.

### Registered User Access

Registered users should be able to:

- Use the full AI assistant.
- Maintain personal mood records.
- Track habits.
- Save articles.
- View personal analytics.
- Maintain preferences.
- Manage their information.

---

# 5. DESIGN SYSTEM AND VISUAL IDENTITY

## 5.1 Brand Identity

**Brand:** WellNest  
**Tagline:** Feel better. Live better.

Design direction: Soft Wellness.

The website should feel:

- Calm.
- Welcoming.
- Trustworthy.
- Modern.
- Premium.
- Minimal.
- Friendly.

Avoid making the website resemble a hospital administration system.

## 5.2 Official Color Palette

| Name | Hex |
|---|---|
| Primary Lavender | #B9A4E8 |
| Deep Purple | #967BC6 |
| Background Cream | #FFF9F1 |
| Surface White | #FFFFFF |
| Blush Pink | #F5DCE8 |
| Soft Sage | #C8DDCE |
| Primary Text | #302B3A |
| Secondary Text | #777180 |

Use colors consistently.

Maintain sufficient text contrast and accessible interaction states.

## 5.3 Typography

Primary font: Plus Jakarta Sans.

Secondary font: Inter.

Use clear typographic hierarchy:

- Large, expressive headings.
- Medium-weight section headings.
- Readable body text.
- Consistent font sizes and line heights.

## 5.4 UI Guidelines

- Rounded cards, approximately 16–22px.
- Rounded buttons, approximately 12px.
- Soft shadows.
- Subtle gradients.
- Spacious layouts.
- Friendly icons.
- Smooth but restrained animations.
- Consistent component spacing.
- Clear hover and focus states.
- Responsive layouts.

Avoid excessive gradients, excessive animations, visual clutter, and unnecessary decorative elements.

## 5.5 Responsive Design

The website must work on:

- Desktop computers.
- Laptops.
- Tablets.
- Mobile phones.

Use responsive layouts and mobile-friendly navigation.

Accessibility should be considered throughout development, targeting WCAG 2.2 AA where practical.

---

# 6. TECHNOLOGY STACK

Use the following technologies unless a genuine technical limitation requires a documented change.

## Frontend

- React.
- Vite.
- TypeScript.
- Tailwind CSS.
- Lucide React.
- Recharts.

## Backend

- Python.
- FastAPI.
- Pydantic.
- SQLAlchemy.

## Database

- PostgreSQL.

## AI

- Groq API initially.
- A suitable supported LLM.
- Server-side AI processing.

## Development

- OpenCode as the primary coding agent.
- Git for version control.
- GitHub for source code hosting.

## Deployment

Choose deployment providers after evaluating compatibility, availability, pricing, and free-tier limitations.

Keep frontend and backend independently deployable.

---

# 7. APPLICATION ARCHITECTURE

Use a separate frontend and backend.

The frontend communicates with the backend through REST APIs.

The backend handles:

- Authentication.
- Authorization.
- Database operations.
- Business logic.
- AI requests.
- Input validation.
- Security controls.

The database stores the required application data.

Never expose database credentials or AI API keys to the browser.

---

# 8. DATABASE DESIGN

Create the following initial database entities.

## users

- id
- email
- password_hash
- display_name
- created_at
- updated_at

## user_preferences

- id
- user_id
- language
- theme
- notification_preferences

## mood_entries

- id
- user_id
- mood_value
- optional_note
- recorded_at

## habit_definitions

- id
- user_id
- title
- category
- description
- created_at

## habit_logs

- id
- habit_id
- user_id
- completion_status
- recorded_at

## wellness_goals

- id
- user_id
- title
- description
- target
- created_at

## ai_conversations

- id
- user_id
- title
- created_at

## ai_messages

- id
- conversation_id
- role
- content
- created_at

## articles

- id
- title
- slug
- description
- content
- category
- source_name
- source_url
- reviewed_at
- published_at

## saved_articles

- id
- user_id
- article_id
- created_at

## activity_logs

- id
- user_id
- activity_type
- created_at

### Database Rules

- Use appropriate foreign keys.
- Use database indexes where necessary.
- Enforce ownership of personal records.
- Validate all input.
- Avoid storing unnecessary sensitive information.
- Implement appropriate retention and deletion policies.
- Do not allow users to access another user's records.

---

# 9. BACKEND API STRUCTURE

Use versioned API routes.

Base path: `/api/v1`

Initial endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register | Registration |
| POST | /auth/login | Login |
| POST | /auth/logout | Logout |
| GET | /users/me | User profile |
| GET | /dashboard | Dashboard information |
| POST | /moods | Create mood entry |
| GET | /moods | Retrieve mood history |
| DELETE | /moods/{id} | Delete mood entry |
| GET | /habits | Retrieve habits |
| POST | /habits | Create habit |
| POST | /habits/logs | Record habit completion |
| GET | /articles | Browse articles |
| GET | /articles/{slug} | Read article |
| POST | /ai/chat | AI assistant |
| GET | /ai/conversations | Conversation history |
| DELETE | /ai/conversations/{id} | Delete conversation |
| GET | /analytics | Personal analytics |

All personal endpoints must enforce authentication and record ownership.

Public Health Library endpoints may be accessed without authentication.

Implement appropriate pagination, filtering, error handling, and validation.

---

# 10. SECURITY AND PRIVACY

Security is a core requirement, not an optional improvement.

Implement:

1. Secure password hashing using an established password-hashing algorithm.
2. Secure session-based authentication.
3. HttpOnly, Secure, and appropriate SameSite cookie settings.
4. CSRF protection where applicable.
5. Input validation.
6. SQL injection protection through safe database operations.
7. XSS protection.
8. Rate limiting.
9. Server-side API key storage.
10. Appropriate CORS restrictions.
11. Authorization checks for all personal records.
12. Secure error handling without leaking internal details.
13. Account deletion.
14. Personal data export.
15. Privacy and consent disclosures.

Use HTTPS in production.

Never commit `.env` files or credentials to GitHub.

Design privacy controls with relevant international requirements in mind, including GDPR where applicable.

---

# 11. HEALTHCARE AND AI SAFETY

WellNest is an educational and wellness support platform.

It is not a diagnostic or treatment platform.

The system must:

- Clearly identify AI-generated content.
- Explain the limitations of AI responses.
- Avoid diagnosis and prescriptions.
- Avoid personalized medication dosage instructions.
- Encourage professional consultation when appropriate.
- Direct users to local emergency services when an emergency may be occurring.
- Avoid assuming a user's country or emergency number.
- Treat sensitive personal information carefully.
- Avoid using personal wellness information for model training without explicit informed consent.

Implement deterministic safety checks alongside AI instructions.

Do not rely exclusively on the language model to detect emergencies.

Provide a clear medical disclaimer throughout relevant areas of the application.

---

# 12. PROJECT DIRECTORY STRUCTURE

Create the following structure:

wellnest/
│
├── AGENTS.md
├── README.md
├── MASTER_SPECIFICATION.md
├── .gitignore
├── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── features/
│   │   │   ├── dashboard/
│   │   │   ├── mood/
│   │   │   ├── habits/
│   │   │   ├── ai/
│   │   │   ├── selfcare/
│   │   │   ├── library/
│   │   │   └── analytics/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── contexts/
│   │   ├── types/
│   │   └── styles/
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── repositories/
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
│
├── docs/
│   ├── SECURITY.md
│   ├── AI_SAFETY.md
│   └── API.md
│
└── scripts/

This is the intended structure. Adapt it when necessary while maintaining modularity.

---

# 13. DEVELOPMENT ROADMAP

Build the application incrementally.

## Milestone 1 — Project Foundation

- Initialize the repository.
- Configure React, Vite, and TypeScript.
- Configure Tailwind CSS.
- Initialize FastAPI.
- Configure PostgreSQL.
- Prepare environment variables.
- Establish the frontend/backend connection.

## Milestone 2 — Public Website

- Landing page.
- About page.
- Explore page.
- Health Library interface.
- Contact page.
- Authentication pages.
- Responsive navigation.

## Milestone 3 — Authentication

- Registration.
- Login.
- Logout.
- Secure sessions.
- Protected routes.
- User profiles.

## Milestone 4 — Dashboard

- Dashboard layout.
- Personalized welcome.
- Wellness overview.
- Quick actions.
- Recent activity.

## Milestone 5 — Mood Tracker

- Mood check-in.
- Optional notes.
- Mood history.
- Calendar interface.
- Trend visualization.

## Milestone 6 — Healthy Habits

- Habit management.
- Personal goals.
- Daily logging.
- Completion tracking.
- Progress indicators.

## Milestone 7 — Self-Care Center

- Breathing exercises.
- Relaxation activities.
- Mindfulness resources.
- Functional timers.

## Milestone 8 — Health Library

- Article database.
- Article listing.
- Search.
- Categories.
- Article details.
- Credible source attribution.

## Milestone 9 — WellNest AI

- Groq API integration.
- Chat interface.
- Conversation management.
- Safety instructions.
- Deterministic safety checks.
- Error handling.
- Rate limiting.

## Milestone 10 — Analytics

- Weekly summaries.
- Monthly summaries.
- Mood trends.
- Habit progress.

## Milestone 11 — Quality Assurance

- Functional testing.
- Security testing.
- Responsive testing.
- Accessibility review.
- API testing.
- Error handling.
- Bug fixes.

## Milestone 12 — Deployment

- Production configuration.
- Frontend deployment.
- Backend deployment.
- Database deployment.
- HTTPS configuration.
- Final production testing.

---

# 14. MVP ACCEPTANCE CRITERIA

The MVP must satisfy the following conditions:

- Visitors can explore the public website.
- Visitors can access public educational content.
- Users can register and authenticate securely.
- Users can access their personal dashboards.
- Mood records can be created, retrieved, and deleted.
- Habits can be created and tracked.
- Self-care activities function correctly.
- Health Library articles are accessible.
- WellNest AI can answer appropriate educational questions.
- AI safety controls are implemented.
- Personal records are protected from unauthorized access.
- The application works on desktop and mobile.
- The project can be deployed and demonstrated.

Prioritize complete and reliable functionality over the number of features.

---

# 15. HACKATHON REQUIREMENTS

The project is being developed for the STEM2Connect AI Hackathon 2026.

Primary judging categories:

- Problem and Impact: 20%.
- Use of AI: 20%.
- Functionality: 20%.
- Learning and Growth: 20%.
- Presentation: 20%.

Submission preparation must include:

1. Public GitHub repository.
2. Source code.
3. Complete README.
4. Installation instructions.
5. AI tool and API attribution.
6. Project description.
7. Primary track identification.
8. Demo video of six minutes or less.

Document OpenCode's contribution as an AI coding assistant.

Document Groq and the model actually used for the AI feature.

Do not claim that features work unless they have been implemented and tested.

---

# 16. DEVELOPMENT RULES FOR OPENCODE

You are the primary AI coding agent implementing WellNest.

Follow these instructions throughout the project.

## Before Coding

1. Read this entire MASTER_SPECIFICATION.md.
2. Inspect the existing development environment.
3. Check which dependencies are installed.
4. Identify missing configuration.
5. Explain the proposed initial setup.
6. Do not overwrite existing files without inspecting them.

## During Development

1. Work incrementally.
2. Follow the approved architecture.
3. Use modular and reusable components.
4. Maintain consistent design.
5. Use TypeScript appropriately.
6. Validate frontend and backend inputs.
7. Keep credentials in environment variables.
8. Follow security and healthcare safety requirements.
9. Avoid unnecessary dependencies.
10. Do not implement unrelated features.

## Code Quality

1. Use meaningful filenames and function names.
2. Avoid enormous components.
3. Keep API calls separate from UI components.
4. Handle loading, empty, success, and error states.
5. Write tests for important functionality.
6. Maintain consistent formatting.
7. Avoid duplicated business logic.
8. Document important implementation decisions.

## Testing

After implementing each significant milestone:

1. Run the frontend build.
2. Run relevant backend tests.
3. Check API functionality.
4. Check for runtime errors.
5. Fix discovered problems.
6. Report any unresolved issues.

Never report successful tests that were not actually executed.

## Communication

After each milestone, report:

- What was implemented.
- Which files were created or modified.
- Which dependencies were installed.
- Which tests were executed.
- Whether those tests passed.
- What remains incomplete.
- What milestone should come next.

## Project Management

Maintain a development checklist.

Do not jump randomly between milestones.

Do not begin a large feature while existing core functionality is broken.

If a technical decision conflicts with this specification, explain the issue and propose a solution before making a major architectural change.

---

# 17. FEATURES OUTSIDE THE INITIAL SCOPE

Do not implement these in the first release:

- Online doctor consultations.
- Appointment booking.
- Prescription management.
- AI disease diagnosis.
- Medical image interpretation.
- Electronic health records.
- Hospital management systems.
- Wearable-device integrations.

These may be considered in future versions after appropriate safety, technical, and regulatory evaluation.

---

# 18. FINAL PRODUCT EXPECTATION

The finished WellNest product should feel like a professional, modern wellness platform.

It must be:

- Visually polished.
- Fully responsive.
- Functionally complete within its MVP scope.
- Secure.
- Accessible.
- AI-powered.
- Easy to understand.
- Suitable for a global audience.

Do not create a static website that merely looks functional.

Every advertised interactive feature must actually work.

Prioritize real functionality, reliability, user safety, and a coherent user experience.

---

# FINAL INSTRUCTION

Begin by inspecting the development environment and reading this specification.

Do not immediately attempt to generate the entire application in one operation.

First, prepare the project foundation and propose an implementation plan for Milestone 1.

Wait for the project owner to approve the initial plan before performing major implementation work.

**Our objective is to build WellNest into a genuinely useful global wellness product, not simply a collection of attractive web pages.**

**WellNest — Feel better. Live better.**