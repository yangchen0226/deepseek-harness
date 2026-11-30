# Application center design

Status: proposed

English | [中文](2026-11-24-application-center-design.zh.md)

## Summary

The application center gives an organization one place to discover official applications, use applications published by its teams, and build new applications in Chat. The Chat workbench collects requirements, produces a draft, and supports testing with a preview of the finished UI before publication. Published applications open as complete enterprise systems with multiple page modules, business records, and state transitions, initially illustrated by a recruitment assessment system, a customer relationship management CRM, and an automated testing platform. Every application card and detail page names its creator, department, version, visibility, status, and update time. This product proposal uses local HTML demonstrations and does not claim a real enterprise publication service.

## Table of Contents

- [Product position and goals](#product-position-and-goals)
- [Information architecture](#information-architecture)
- [Application categories and lifecycle](#application-categories-and-lifecycle)
- [Overview page](#overview-page)
- [Detail page](#detail-page)
- [Conversational construction](#conversational-construction)
- [Test workflow](#test-workflow)
- [Publication to the enterprise platform](#publication-to-the-enterprise-platform)
- [State model](#state-model)
- [Roles and permissions](#roles-and-permissions)
- [Data model and mock data](#data-model-and-mock-data)
- [Routes and context](#routes-and-context)
- [Interaction and visual rules](#interaction-and-visual-rules)
- [Implementation split](#implementation-split)
- [Acceptance criteria](#acceptance-criteria)
- [Open questions and limitations](#open-questions-and-limitations)
- [Dev Note](#dev-note)

-----

<a id="product-position-and-goals"></a>

## Product position and goals

The application center lets Agent Workshop members discover and use enterprise systems and lets creators build them through Chat. A finished system has business modules, maintainable data objects, flows across pages, and persistent records; users complete business operations through its pages. Chat supports requirement collection, construction, iteration, and testing. Agent Center continues to manage agent definitions and execution evidence, and Knowledge Center manages citable knowledge collections.

| Primary example | System modules | Business objects | Main flow |
| --- | --- | --- | --- |
| Recruitment assessment system | Recruitment overview, Candidates, Jobs, Scoring rules | Candidate profiles, resume attachments, jobs, assessments | Upload resume → associate job → score → review → update candidate status |
| Customer relationship management CRM | Sales overview, Customers, Opportunities, Follow-ups | Customer profiles, contacts, opportunities, follow-up records | Create customer → create opportunity → record follow-up → advance sales stage → view sales summary |
| Automated testing platform | Quality overview, Cases, Plans, Executions, Defects | Test cases, test plans, execution records, defects | Maintain cases → arrange plan → select environment and execute → view report → track defects |

Production systems must persist business objects, relationships, state changes, and operation records; changing pages or ending the build conversation must not lose them. The HTML prototype demonstrates only selected page flows and local fixtures, without an enterprise persistence service. Uploads illustrate attachment interactions without parsing resumes; test execution and scoring use sample states without connecting to production environments.

The common Agent Workshop sidebar remains the shell for every application-center page. The new entry is placed after “Plugins” and before “Automations”; it uses the same sidebar, workspace selector, account menu, typography, tokens, and motion rules. The application center does not create a product-specific sidebar.

| Goal | Product rule | Observable result |
| --- | --- | --- |
| Find a useful application quickly | Search and filter official and enterprise applications from one list | A member can open an application without knowing its creator or route |
| Build without learning a form builder | Start from Chat and collect requirements in the real composer | The creator can describe the scenario in ordinary language and see missing requirements called out |
| Test before publication | Bind every run to a draft revision and show its inputs, steps, finished UI preview, result, and failure reason | A creator can verify the business interface, reproduce a passing run, and understand a failed run |
| Use a finished business application | Open a dedicated application page for the published version | Members work through module navigation, forms, business lists, detail views, dashboards, and state transitions |
| Publish safely | Publish only a passed, immutable snapshot with an explicit audience and review decision | Editing a draft cannot change an already published version |
| Make ownership visible | Show creator, department, visibility, status, version, and update time wherever an application is listed | A user can decide whether an application is maintained and appropriate for the task |

The first release optimizes for a small, understandable application catalog. It does not attempt to replace the runtime plugin market, provide a general low-code canvas, or allow an application to silently widen its tools or data access.

-----

<a id="information-architecture"></a>

## Information architecture

The application center has a shallow path from discovery to use. Detail, build, test, and publication remain connected by the application identifier and draft revision, so a user can return to the exact state that produced a result.

| Surface | Planned route | Owns | Primary action |
| --- | --- | --- | --- |
| Application overview | `application-center.html` | Search, filters, tabs, cards, and the creator's draft list | Open or start an application |
| Application detail | `application-center.html?app=<id>` | Description, owner, department, permissions, versions, test history, and actions | Use, edit, test, publish, or archive |
| Build conversation | `chat.html?mode=app-builder&draft=<id>&return=apps` | Requirement collection, draft revisions, and the current build context | Describe the application and ask the workbench to refine it |
| Published application | `application-run.html?app=<id>&version=<version>` | The published version's business UI, records, results, and task actions | Use the application through its dedicated interface |
| Test preview | The build conversation's preview panel or a preview opened from it | Draft UI, fixture inputs, run progress, logs, result, and feedback | Preview, run, cancel, retry, and accept a test result |
| Publication review | Detail page or a review drawer opened from it | Snapshot, audience, release note, reviewer decision, and audit record | Submit, approve, return, publish, or archive |

The overview has three primary tabs: **Official**, **Enterprise**, and **My drafts**. Official and Enterprise are application categories; **My drafts** is a work view of applications that the current user can edit, not a third category. Official applications are platform-owned and read-only. Enterprise applications are published by an organization or department. The Official and Enterprise tabs show only published snapshots that the current user is eligible to use; creators and maintainers can see unpublished management states in My drafts or on the detail page. One application can have a published version and a newer draft revision at the same time, but the draft state must not replace the catalog state.

The “Build an application” action is visible in the overview header and in the empty state for My drafts. A card's “Use” action opens the finished business UI for the published version at `application-run.html?app=<id>&version=<version>`. A card's “Edit” or “Continue building” action opens the Chat build conversation with the stored draft revision and return route.

-----

<a id="application-categories-and-lifecycle"></a>

## Application categories and lifecycle

Category describes ownership and governance. Status is split into catalog status and draft status. The only categories are Official and Enterprise; My drafts is a work view. An enterprise application can keep a published catalog version while a newer draft is building, testing, or in review.

| Category | Owner | Default audience | Editing rule | Typical examples |
| --- | --- | --- | --- | --- |
| Official | Platform product team | All eligible tenant members | Members cannot edit the official definition; the platform publishes new versions | Recruitment assessment system, customer relationship management CRM, automated testing platform |
| Enterprise | Tenant or department maintainer | The audience selected at publication | The creator and authorized maintainers edit a new draft; published versions remain immutable | Recruitment assessment · campus edition, East-region sales CRM, release regression platform |

The lifecycle is versioned. The catalog records `catalogStatus` and `publishedVersion`; the draft records `draftStatus` and `draftRevision`. A draft revision is the unit of editing and testing. A publication snapshot copies the tested revision and records the publication decision. Later edits create a new draft revision and never mutate the snapshot that users already installed or used. Only snapshots with `catalogStatus=Published` appear in the Official or Enterprise usable catalog; maintainers can see that snapshot alongside an unpublished draft in the management view.

-----

<a id="overview-page"></a>

## Overview page

The overview page should answer three questions without opening a detail page: what can I use, who maintains it, and whether it is safe to rely on today. The page uses the existing Agent Workshop content width and card density, with a compact list view available when a department has many applications.

The header contains the page title, a short explanation, the “Build an application” button, and a search field. Search matches application name, description, category, creator, department, and declared capabilities. Filters are additive and have a visible reset action:

- Category: official or enterprise; filter the My drafts work view separately.
- Catalog status: published, offline, or archived; My drafts separately shows draft status: draft, building, to test, testing, test failed, test passed, to publish, in review, or returned.
- Visibility: only me, department, or enterprise.
- Department: the departments visible to the current user.
- Updated time: last 7 days, last 30 days, or all.

Each card or row shows the following fields in the same order so that scanning remains stable:

1. Application icon and name.
2. One-sentence description and the primary task it supports.
3. Category badge and catalog-status badge with text and an icon; management views show draft status separately.
4. Creator, creator department, owner department, and maintainers.
5. Published version or draft revision, and last updated time.
6. Visibility and required data or tool grants.
7. Contextual action: Use, Continue building, Test, Review, or Open detail.

Official cards include a platform-maintained mark. Enterprise cards include the maintainer's department. Draft cards include the last incomplete requirement or the latest test result so that “continue” has a clear reason. A published card gets its primary status from the catalog; an authorized maintainer can see a draft hint for the same application. The page never sorts by install count; the default order is curated official applications first, then recently updated enterprise applications, then the user's drafts. A future ranking must state its evidence source.

Loading uses card skeletons. An empty state names the active tab and offers one next action. A provider or catalog error appears inline with a retry and a diagnostic identifier. A search with no matches does not imply that the application does not exist; it states that no visible application matches the current filters.

-----

<a id="detail-page"></a>

## Detail page

The detail page is the decision surface for one application. It must make the application useful before it asks the user to understand how it was built, and it must make access and ownership visible before the primary action is pressed.

The top section contains the application icon, name, description, category, catalog status, published version, and primary action; maintainers also see the current draft status. The action is Use for an eligible published version; in the draft view it is Continue building for an editable draft, Test for a testable draft, and Review or Publish when the current user has the corresponding permission. Offline and archived applications show why they cannot be started; historical versions retain readable descriptions, but historical links cannot bypass offline or archive restrictions.

The body contains these sections:

- **What it does.** The user task, expected input, business UI preview, output examples, and known limits.
- **Who owns it.** Creator, creator department, owner department, maintainers, creation date, last update, and support contact when available.
- **What it can access.** Data sources, knowledge collections, tools, memory scopes, and approval requirements. Grants are stated as capabilities and collections, never as an opaque permission number.
- **Who can use it.** Current visibility, department restrictions, enterprise policy, and the reason a user is denied when they are outside the audience.
- **Versions and tests.** Published versions, draft revisions, test runs, pass criteria, failure reasons, and the snapshot linked to each publication decision.
- **Activity and audit.** Creation, edits, test runs, review decisions, publication, offline, and archive events with actor and time.

The version selector defaults to the version the user is allowed to use. A reviewer can inspect the candidate snapshot and the diff from the previous published version. A creator can open the latest draft without overwriting a published version. Destructive actions such as taking an application offline or archiving it require a confirmation naming the application, version, audience, and effect on current users.

-----

<a id="conversational-construction"></a>

## Conversational construction

Building and testing an application start in the Chat workbench. The creator uses the conversation to explain the job, resolve ambiguity, request UI changes, and review draft revisions. Requirement collection stays in the real text composer with a short translucent hint. Once a testable draft exists, the creator can preview the finished business UI without leaving the build context.

### Entry and context

When the creator selects “Build an application”, the client opens `chat.html?mode=app-builder&draft=new&return=apps`; the first submitted requirement creates a draft identifier and updates the route to `draft=<id>`. The empty composer shows a short translucent starter hint, such as “描述系统模块、业务对象、操作流程和使用团队”. The user types and sends their own request, for example “搭建一个招聘评估系统，支持上传简历、按岗位评分、人工复核并跟踪候选人状态。” Selecting “Build a similar application” on a finished system opens `chat.html?mode=app-builder&draft=new&template=<type>&return=apps`; `template` provides only opening suggestions and an input hint, without creating a draft or sending a message automatically. An existing draft opens the build route with its latest revision, unresolved questions, and previous messages.

The route carries only context identifiers and the return destination. It does not carry credentials, private records, or a complete application definition in the URL. The client saves a draft before navigating, and a refresh restores the same draft and conversation. The return action goes to `application-center.html?app=<id>` for an existing application or `application-center.html?draft=<id>` for a draft that has not yet been published.

### Requirement collection

The assistant collects the smallest set of requirements that changes application behavior. It asks one question at a time and explains why the answer matters. The initial collection is:

| Requirement | Example answer | Why it matters |
| --- | --- | --- |
| Name and primary job | “招聘评估系统” | Gives the application a stable catalog identity and a clear entry sentence |
| Target users and audience | “招聘团队与用人部门” | Sets the candidate audience; does not replace the creator's organization identity |
| Modules, objects, and flows | “候选人、岗位、评分规则；上传、评估、复核、推进状态” | Defines business pages, fields, object relationships, operations, and persistence requirements |
| Data sources | “经授权的简历附件与岗位库” | Determines connectors, citations, and test fixtures |
| Access and approval | “招聘成员维护档案，用人经理确认评估” | Prevents a test from hiding a grant or approval requirement |
| Failure behavior | “附件解析失败可重试，无候选人时显示空状态” | Makes empty and degraded results testable |

The composer shows a single translucent natural-language hint without inserted required placeholders or nested fill-in boxes. When a requirement is missing, the assistant points to the missing concept in the next sentence and leaves the draft editable. Hint text is not part of the input value; any nonempty free-form text can be sent. The user can say “先按这个假设试跑” to create a testable draft while the assumption remains visibly marked as provisional.

### Draft revisions

Every behavior-changing answer creates a revision with a revision number, author, timestamp, changed requirements, and unresolved assumptions. Draft creation records `createdBy` and `creatorDepartment` from the signed-in organization identity; authorized users set application ownership through `ownerDepartment` and `maintainers`; target users described in the conversation only populate `audience`. These three field groups must not be inferred from or substituted for one another. Display-only changes such as an icon or description do not invalidate a behavior test. A behavior change invalidates the current test evidence and returns the draft to “待测试”. The conversation keeps the previous revision visible for comparison and offers “恢复此版本” without deleting later revisions.

The draft summary in the Chat preview panel shows the application name, intended users, system modules, business objects, main flow, data sources, grants, persistence requirements, limitations, current revision, and open questions. The creator can switch from the summary to a UI preview bound to the same revision, try its forms and controls with the selected fixture, and inspect its list, detail, chart, and empty states. Requirements remain editable through Chat, and the summary and UI preview update after the assistant acknowledges a change.

### Using a published application

Selecting “Use” opens `application-run.html?app=<id>&version=<version>` and binds the application page to `appId` and `publishedVersion` or `snapshotId`. The header displays the application name, version, creator, and department. The page presents business-specific module navigation, records, forms, and operations, such as candidate details with assessment review, customer opportunities with follow-up records, or test cases, plans, execution reports, and defect management. Read-only published data can load when the page opens; user-triggered analysis or writes require the relevant action. Business records and flows remain visible in the application UI, and using the system does not require entering Chat. The run uses the current user's identity, permissions, and connector grants, never the creator's personal grants. When no matching data exists, the UI keeps its structure and shows the declared empty state without invented records or charts. An open application remains bound to its snapshot; publishing a newer catalog version does not silently replace it.

-----

<a id="test-workflow"></a>

## Test workflow

Product testing verifies module navigation, data operations, state transitions, persistence, permissions, empty results, and failures for one draft revision. The creator starts and reviews tests in the Chat build context, with an interactive preview of that revision's interface. The local prototype action “Prepare page-flow demo” only prepares fixture pages and mock states; it does not prove that real scoring, file parsing, test execution, or backend persistence has completed. The application is ready for publication only after the creator accepts the result and all publication checks pass.

The creator starts a test from the Chat preview panel or by asking “用样例跑一次”. The test dialog asks for an approved fixture or a clearly named input and opens the matching draft UI preview. The preview uses the same page structure and interactions as the published application, carries a visible draft and fixture label, and does not replace or modify the published version. It does not silently read a private account or production record. If a real connector is enabled later, the dialog must show the connector, scope, read/write mode, and approval requirement before the run starts.

The run has these visible stages:

1. **Queued.** The revision and input fixture are locked for this run.
2. **Preparing.** Sources, grants, and required approvals are checked.
3. **Running.** The step timeline shows business operations, record validation, state transitions, service calls, and elapsed time.
4. **Result review.** The finished UI preview shows output, citations, missing data, empty states, and policy decisions together; the creator can verify its controls and navigation.
5. **Completed, failed, cancelled, or timed out.** The terminal state states the cause and the next safe action.

The test result records the revision, input fixture, data-source versions, grant set, model configuration, result summary, logs, duration, and outcome. It does not copy private source content into the catalog. A successful run must satisfy the declared output contract, render the tested business UI and its key interactions correctly, use only declared grants, preserve required citations, handle the configured empty-result behavior, and complete without an unresolved error. The creator must explicitly select “认可当前效果” for both the UI and result before the revision can enter “待发布”.

Failure handling is part of the test design:

- A missing field returns to the composer with the exact requirement to complete.
- A denied grant stops the dependent step and names the grant; the run cannot be reported as passed.
- A connector timeout offers retry with the same revision or a return to editing.
- An empty result shows the declared feedback in the business UI's empty state and never renders invented records, answers, or charts.
- Cancellation keeps the partial log and marks the run cancelled; it does not create pass evidence.
- A failed test can be rerun after a safe retry or a new revision. It cannot be promoted by changing only the status label.

-----

<a id="publication-to-the-enterprise-platform"></a>

## Publication to the enterprise platform

Publication creates a versioned application record in the enterprise application platform. It is a governance action, not a save button. The platform receives a snapshot that points to a passed test and records who approved the audience and grants.

Before submission, the creator completes a publication checklist:

- Name, icon, description, support contact, and primary task are complete.
- The snapshot revision has a current passing test that includes the business UI preview and its key interactions.
- Data sources, tools, memory scopes, knowledge collections, and approval behavior are declared.
- The visibility is one of only me, department, or enterprise, and the selected audience is explicit.
- The release note explains user-visible behavior and known limitations.
- The creator confirms that the submitted snapshot is the one they reviewed.

The submission creates a review request with the candidate version, diff from the previous version, test evidence, grant diff, visibility, owner department, release note, and creator identity. The review screen has separate decisions for behavior, data access, and audience. A department administrator can approve a department application. An enterprise administrator can approve enterprise visibility and manage enablement, recommendation, and grants for official applications inside the tenant; only the platform owner can change an official definition or publish a new official version. A reviewer can return the request with a reason; returning never mutates the candidate snapshot or the previous published version.

After approval, the platform publishes the immutable snapshot and returns to `application-center.html?published=<id>` with a success state that names the version and audience and offers “Open application”. That action opens `application-run.html?app=<id>&version=<version>`. The application card shows “已发布”, its version, creator, department, and publication time. Continuing to edit creates a new draft revision. A new publication must pass and review the new snapshot even when the previous version remains active.

Taking an application offline blocks new launches and explains what happens to active application tasks. Archiving removes it from default discovery while retaining its audit trail and published snapshots. Restoring an archived application is a new governance action; it does not silently republish a changed draft.

-----

<a id="state-model"></a>

## State model

The application center uses one state vocabulary for cards, detail pages, Chat preview, and review drawers, but stores `catalogStatus` and `draftStatus` separately. Catalog status includes unpublished, published, offline, and archived; draft status covers the editing flow from Draft to In review and Returned. A state is authoritative only when the catalog or review service records it; the client must not infer “published” from a completed local test.

| State | Meaning | Allowed next actions |
| --- | --- | --- |
| Draft | A definition exists but required information may be missing | Continue building, delete draft, or pause |
| Building | The creator is collecting or changing requirements | Save a revision, continue building, or pause |
| To test | A behavior revision is complete but has no current passing evidence | Start a test or continue editing |
| Testing | A run is active for a locked revision and fixture | View progress or cancel |
| Test failed | The latest run did not satisfy a check | Inspect logs, retry safely, or create a new revision |
| Test passed | The current revision has a passing run that the creator can review | Accept the result or continue editing |
| To publish | The creator accepted the result and is completing publication metadata | Edit metadata, submit for review, or return to testing |
| In review | A snapshot is waiting for an authorized reviewer | Inspect, approve, or return with a reason |
| Returned | A reviewer supplied a reason and the candidate snapshot is retained | Read the reason and continue editing; test and submit the new revision again |
| Unpublished | The catalog has no launchable published snapshot yet | Continue building, test, or submit for review in the draft view |
| Published | An immutable snapshot is available to its declared audience | Use, create a new revision, take offline, or archive |
| Offline | New launches are blocked while the record and snapshots remain | Restore through an authorized review or archive |
| Archived | Discovery is disabled and the record is retained for audit | Restore through a new governance action |

The normal draft path is Draft → Building → To test → Testing → Test passed → To publish → In review. Approval creates a published version from the candidate snapshot; the source draft is marked published and that editing cycle ends. A failed run goes to Test failed and then back to To test or Building. A returned review goes to Returned, then to Building when the creator resumes editing. The catalog version remains published until it is taken offline or archived; creating a new draft does not move the catalog version backward into editing.

-----

<a id="roles-and-permissions"></a>

## Roles and permissions

Permissions are evaluated against both the user's role and the application's visibility. A department name in a card is descriptive; it is not itself an authorization grant.

| Role | Can do | Cannot do |
| --- | --- | --- |
| Member | Discover visible applications, use eligible published versions, run allowed tests on their own drafts | Edit an official definition, publish to a department or enterprise audience, or view restricted drafts |
| Creator | Create drafts, collect requirements, run tests, accept results, submit a snapshot, and edit drafts they own | Approve their own enterprise publication or widen an existing audience without review |
| Department administrator | Review and publish applications scoped to the department, manage department maintainers, take department applications offline | Approve enterprise-wide visibility unless also an enterprise administrator |
| Enterprise administrator | Manage tenant-level enablement, recommendation, and grants for official applications; approve enterprise visibility; manage catalog policy and offline, archive, and restore actions for enterprise applications | Change official definitions, publish official versions, or read private source records merely because they administer the catalog |
| Platform owner | Publish official versions, manage official metadata and platform-wide review policy | Inherit a tenant's private application data without an explicit grant |

Every denied action returns a reason tied to the missing role, visibility, or grant. The UI does not hide a review decision as a generic “something went wrong”. Audit records include actor, role at decision time, application, version or draft revision, action, result, reason, and timestamp.

-----

<a id="data-model-and-mock-data"></a>

## Data model and mock data

The catalog has separate records for the application identity, editable draft revisions, test runs, publication snapshots, and review requests. This separation keeps an immutable published version independent from the creator's next conversation.

| Record | Required fields | Ownership rule |
| --- | --- | --- |
| Application | `id`, `name`, `description`, `category`, `createdBy`, `creatorDepartment`, `ownerDepartment`, `maintainers`, `audience`, `catalogStatus`, `publishedVersion`, `updatedAt` | The identity survives draft revisions and publication snapshots; creator organization identity, application ownership, and usage audience are stored separately |
| Draft revision | `draftId`, `appId`, `revision`, `draftStatus`, `requirements`, `dataSources`, `grants`, `outputContract`, `assumptions`, `createdBy`, `creatorDepartment`, `createdAt` | The creator and authorized maintainers can create a new revision; old revisions remain readable |
| Test run | `runId`, `appId`, `revision`, `fixture`, `steps`, `result`, `outcome`, `durationMs`, `createdAt` | A run is append-only and points to exactly one revision |
| Publication snapshot | `snapshotId`, `appId`, `version`, `revision`, `testRunId`, `visibility`, `department`, `releaseNote`, `publishedBy`, `publishedAt` | The snapshot is immutable after publication |
| Review request | `reviewId`, `snapshotId`, `decision`, `reviewer`, `reason`, `createdAt`, `decidedAt` | A return creates a new decision event; it does not rewrite the candidate |

The first HTML prototype can use local mock data with the following records:

| ID | Name | Category | Creator | Creator department | Owner department | Catalog status | Draft status | Version/revision | Audience |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `recruitment-suite` | Recruitment assessment system | Official | Platform operations | AI product | Platform product | Published | — | v2.1.0 | Enterprise |
| `crm-suite` | Customer relationship management CRM | Official | Platform operations | Business intelligence | Platform product | Published | — | v3.2.0 | Enterprise |
| `testing-platform` | Automated testing platform | Official | Platform operations | Engineering productivity | Platform product | Published | — | v1.8.0 | Enterprise |
| `recruitment-campus` | Recruitment assessment · campus edition | Enterprise | Lin Xiao | Human resources | Recruitment operations | Published | — | v1.2.0 | Department |
| `crm-east` | East-region sales CRM | Enterprise | Chen Chen | Sales | Sales operations | Published | — | v2.4.1 | Department |
| `testing-release` | Release regression platform | Enterprise | Zhou Ning | Engineering | Engineering productivity | Published | — | v1.3.0 | Department |
| `draft-recruitment-ops` | Recruitment assessment · operations roles | Enterprise | Zhang Fan | Marketing | Recruitment operations | — | Building | r1 / v0.1.0 | Human resources team |
| `draft-testing-mobile` | Mobile automated testing platform | Enterprise | Zhang Fan | Engineering productivity | Engineering productivity | — | Building | r1 / v0.1.0 | Quality assurance team |

Mock data must make category, creator, department, status, version, and `updatedAt` visible in the UI. A local preview may simulate selected record operations, test progress, review decisions, and publication redirects, but it must label the result as local demo data and must not imply that a real enterprise application was published, a file was parsed, or an automated test was executed.

-----

<a id="routes-and-context"></a>

## Routes and context

The routes below define the catalog, Chat build context, and finished application separately. The HTML prototype may simulate their data and state transitions locally; these routes do not imply that production authorization or publication services exist.

| Route | Designed behavior | Prototype and service limits |
| --- | --- | --- |
| `application-center.html` | Render the application overview | Local catalog demonstration |
| `application-center.html?app=<id>` | Open detail for one catalog record | Local metadata; no production catalog service |
| `application-center.html?draft=<id>` | Resume a draft and show its current status | Local draft state; no shared draft service |
| `chat.html?mode=app-builder&draft=<id>&return=apps` | Open Chat for application construction and testing, with a finished UI preview and a return to the catalog | Draft, test, and publication state are local demonstrations |
| `application-run.html?app=<id>&version=<version>` | Open a finished business UI bound to the published version; offer Chat as assistance | Task interfaces use mock data until their services are connected |
| `application-center.html?published=<id>` | Confirm the newly published version, show its audience, and offer Open application | Local publication confirmation; no enterprise publication service |
| `agent-builder.html?id=<id>#intent=<text>` | Preserve the existing Agent Builder demonstration route as a compatibility blueprint | Supported today by `agent-builder.js` for local draft, test, and review simulation |

The application-center navigation entry follows `plugins` in `app.js` and appears in the `pages.html` directory; every route keeps the common Agent Workshop sidebar, with Application Center selected on the finished application page. The Chat build route parses `mode`, `draft`, and `return`; the finished application route parses `app` and `version` and binds to the selected snapshot; `uiTemplate` is `recruitment-suite`, `crm-suite`, or `testing-platform`, and enterprise copies reuse the corresponding template. The existing `agent-builder.html` flow remains a reference for requirement collection, test cards, revision history, and review states.

When a user opens a detail link from a conversation, the route may carry a session identifier in addition to `app`. The application center must never put private message text or credentials into a query string. Invalid or expired identifiers render an inline recovery state with a link back to the overview.

-----

<a id="interaction-and-visual-rules"></a>

## Interaction and visual rules

The application center follows Agent Workshop's existing visual foundation so that changing centers does not feel like changing products. It reuses the common sidebar, workspace row, buttons, field controls, icons, spacing tokens, light and dark themes, and reduced-motion behavior. Brand illustrations use scenario variants of the user's supplied Red Bear IP assets, and icons retain the existing matching-color line-and-fill style; application artwork can distinguish categories while the icon system preserves a consistent size, contrast, and fallback glyph.

The main interaction rules are:

- Use one clear primary action per surface. “Use”, “Continue building”, “Run test”, and “Submit for review” must not compete in the same visual weight.
- Keep requirement collection in the real composer. Use a short translucent hint for missing information instead of nested form panels in the input area.
- Show status with text, an icon, and color. Color alone cannot distinguish test failure, review, offline, or archive.
- Animate tab changes, card expansion, and test progress with short transitions. Respect `prefers-reduced-motion` by switching directly between states.
- Keep test logs collapsed to a summary after completion, while preserving the last failed step expanded for recovery.
- Confirm audience widening, publication, offline, and archive actions. The confirmation names the application, version, audience, and irreversible or delayed effect.
- Preserve focus after returning from Chat, dialogs, and review drawers. All actions work with keyboard focus and have accessible labels.
- On narrow screens, turn the detail side panel into a drawer, stack card metadata, and keep the primary action visible without horizontal scrolling.

-----

<a id="implementation-split"></a>

## Implementation split

The design can be implemented in increments that each leave a reviewable surface:

1. **Catalog shell.** Use `application-center.html`, the shared navigation entry, page-directory entry, mock catalog, tabs, search, filters, cards, and the common empty/loading/error states.
2. **Detail and draft routing.** Use `application-center.html?app=...` and `?draft=...`, detail sections, version history, ownership metadata, and resume actions. Keep published snapshots read-only.
3. **Chat construction and testing.** Add application-building context plus `draft` and `return` parsing to the Chat workbench. Reuse the existing composer, draft storage, revision summary, and Agent Builder interaction patterns.
4. **Finished UI and test preview.** Add `application-run.html?app=<id>&version=<version>` with module pages, business records, state transitions, and operations for recruitment assessment, CRM, and automated testing systems. Preview the same UI in the Chat test context with fixture selection, run progress, logs, cancellation, retry, result acceptance, and evidence bound to a revision. Chat assistance does not replace the finished UI.
5. **Review and publication mock.** Add publication metadata, audience selection, role-aware review states, immutable snapshot display, `published` return state, offline, archive, and audit events.
6. **Service integration.** Replace local mock data with catalog, draft, test, review, and publication APIs. Add server-side authorization, append-only audit records, data-source adapters, and real execution isolation before presenting publication as a production capability.

The first five increments belong to the HTML replica and should be explicitly labelled as local simulation. The final increment is a product implementation and requires a backend design, security review, and real-server verification; it is outside this document's prototype scope.

-----

<a id="acceptance-criteria"></a>

## Acceptance criteria

- The common Agent Workshop sidebar contains an Application Center entry after Plugins; no application-specific sidebar replaces it.
- A member can open the overview, search by task or name, filter by category, status, visibility, department, and update time, and reset filters.
- Official applications are clearly marked, read-only, and directly usable by an eligible member.
- Selecting Use opens `application-run.html?app=<id>&version=<version>` bound to the published snapshot, showing the application name, version, creator, and department. The page exposes a system UI with multiple modules and business operations, uses the current user's grants, and shows empty states without invented data.
- Every card and detail header displays name, description, category, creator, department, version, status, visibility, and updated time.
- The creator department comes from the signed-in organization identity; owner department and usage audience are stored separately and cannot be replaced automatically from target users described in a conversation.
- The Official and Enterprise usable catalogs show only eligible published snapshots; My drafts is a work view and draft status cannot overwrite catalog status.
- A creator can start a build from the overview and arrive in Chat with a draft identifier and return route preserved; Chat owns requirement collection, iteration, and testing.
- The build flow collects requirements in the real composer, identifies missing requirements, supports ordinary free-form text, and saves revisions across refreshes.
- A behavior change invalidates old test evidence; a display-only metadata change does not.
- A test run shows queued, preparing, running, result review, and terminal states, with progress, logs, cancellation, retry, and a reason for failure. The creator can interact with the finished UI preview for the tested revision.
- A test cannot pass when a required grant is denied, a required output field is missing, or the run is cancelled or timed out.
- A creator must explicitly accept both the current UI and result before submitting a publication snapshot.
- Publication requires a passing test for the submitted revision, a complete metadata and grant declaration, an explicit audience, a release note, and an authorized review decision.
- A published snapshot is immutable; editing creates a new draft revision and cannot change the version already visible to users.
- The catalog shows creator, department, status, version, visibility, and publication time after returning from a successful publication and offers an Open application action to the published UI.
- Department and enterprise review permissions are enforced by role and audience, and denied actions explain the missing authorization.
- Offline and archive actions name their effect on current users, retain the audit trail, and do not silently publish a changed draft.
- The prototype labels all catalog, test, review, and publication results as local mock data and does not claim to call a real model, connector, or enterprise platform.
- Catalog, Chat build, and finished application routes are documented separately, and invalid identifiers recover to the overview.
- The application center works with the existing light and dark themes, keyboard focus, reduced motion, and narrow-screen layout.

-----

<a id="open-questions-and-limitations"></a>

## Open questions and limitations

The first product decision is which applications may be visible to all enterprise users by default and whether a department administrator or a dedicated application owner approves department publication. The data-source model also needs an owner for connector credentials, environment selection, and the boundary between a test fixture and production data. Official applications need a release policy that states whether their version cadence is independent of tenant applications.

The HTML prototype uses local data for application cards, Chat construction, selected system page flows, and publication state; production file storage, resume parsing, scoring services, automated test execution, and enterprise data persistence are not connected. Its local “published” state is not an enterprise publication service. These limits must remain visible until real APIs, authorization, and connectors exist. Production operation is outside the prototype scope.

Published applications require business UIs with multiple modules, business objects, flows, and persistence; Chat supports construction, iteration, and testing. Open decisions include whether an application may call another application, how billing is attributed to a department, how test logs are retained and deleted, and how UI definitions are stored and rendered in production. The final catalog API, event schema, connector SDK, and reviewer escalation policy remain part of the implementation design.

<a id="dev-note"></a>

## Dev Note

None.
