# 06 — Data Model (ERD)

Normative field lists are in Spec §6; this document shows relationships, scoping and invariants. All PKs are UUID; every entity has `created_at`, `updated_at` and a `folder` (or `IAM_SCOPE_FIELD`).

## 1. IAM

```mermaid
erDiagram
  FOLDER ||--o{ FOLDER : "parent_folder"
  FOLDER ||--o{ FOLDER_ANCESTOR : "closure"
  FOLDER ||--o{ PERIMETER : contains
  FOLDER ||--o{ USER_GROUP : serves
  USER }o--o{ USER_GROUP : "member of"
  ROLE }o--o{ PERMISSION : grants
  ROLE_ASSIGNMENT }o--|| ROLE : role
  ROLE_ASSIGNMENT }o--o| USER : "user (xor)"
  ROLE_ASSIGNMENT }o--o| USER_GROUP : "user_group (xor)"
  ROLE_ASSIGNMENT }o--o{ FOLDER : perimeter_folders
  USER ||--o{ PERSONAL_ACCESS_TOKEN : owns
  FOLDER {
    uuid id
    string name
    enum content_type "GL|DO|EN"
    bool builtin
  }
  ROLE_ASSIGNMENT {
    uuid id
    bool is_recursive
    bool builtin
  }
  USER {
    uuid id
    string email "unique ci"
    bool is_active
    bool is_superuser
    json preferences
  }
```

## 2. Libraries & referential

```mermaid
erDiagram
  STORED_LIBRARY ||--o| LOADED_LIBRARY : "imported as"
  LOADED_LIBRARY }o--o{ LOADED_LIBRARY : dependencies
  LOADED_LIBRARY ||--o{ FRAMEWORK : creates
  LOADED_LIBRARY ||--o{ REFERENCE_CONTROL : creates
  LOADED_LIBRARY ||--o{ THREAT : creates
  LOADED_LIBRARY ||--o{ RISK_MATRIX : creates
  FRAMEWORK ||--o{ REQUIREMENT_NODE : has
  REQUIREMENT_NODE }o--o{ REFERENCE_CONTROL : suggests
  REQUIREMENT_NODE }o--o{ THREAT : addresses
  STORED_LIBRARY {
    string urn
    int version
    text content
    string hash_checksum
    bool is_loaded
  }
  REQUIREMENT_NODE {
    string urn
    string parent_urn
    int order_id
    bool assessable
    int depth
    json implementation_groups
    int weight
  }
  RISK_MATRIX {
    json json_definition
    bool is_enabled
  }
```

## 3. Compliance, controls, evidence

```mermaid
erDiagram
  PERIMETER ||--o{ COMPLIANCE_ASSESSMENT : scopes
  FRAMEWORK ||--o{ COMPLIANCE_ASSESSMENT : "immutable"
  COMPLIANCE_ASSESSMENT ||--o{ REQUIREMENT_ASSESSMENT : "generated 1 per node"
  REQUIREMENT_NODE ||--o{ REQUIREMENT_ASSESSMENT : evaluates
  COMPLIANCE_ASSESSMENT ||--o{ REQUIREMENT_ASSIGNMENT : delegates
  REQUIREMENT_ASSIGNMENT }o--o{ REQUIREMENT_ASSESSMENT : covers
  REQUIREMENT_ASSIGNMENT }o--o{ USER : assignees
  REQUIREMENT_ASSIGNMENT ||--o{ ASSIGNMENT_EVENT : logs
  REQUIREMENT_ASSESSMENT }o--o{ APPLIED_CONTROL : "satisfied by"
  REQUIREMENT_ASSESSMENT }o--o{ EVIDENCE : "proven by"
  REFERENCE_CONTROL ||--o{ APPLIED_CONTROL : "template for"
  APPLIED_CONTROL }o--o{ EVIDENCE : evidences
  APPLIED_CONTROL }o--o{ ASSET : protects
  EVIDENCE ||--o{ EVIDENCE_REVISION : versions
  COMPLIANCE_ASSESSMENT {
    string ref_id "CA-n"
    string version
    enum status
    bool is_locked
    json selected_implementation_groups
  }
  REQUIREMENT_ASSESSMENT {
    enum status
    enum result
    int score
    bool is_scored
    bool selected
    enum review_state
  }
  REQUIREMENT_ASSIGNMENT {
    enum status "draft..closed"
  }
  EVIDENCE_REVISION {
    int version
    string hash "sha256"
    int size
    string content_type
  }
```

## 4. Assets & risk

```mermaid
erDiagram
  ASSET }o--o{ ASSET : parent_assets
  PERIMETER ||--o{ RISK_ASSESSMENT : scopes
  RISK_MATRIX ||--o{ RISK_ASSESSMENT : "immutable"
  RISK_ASSESSMENT ||--o{ RISK_SCENARIO : contains
  RISK_SCENARIO }o--o{ ASSET : affects
  RISK_SCENARIO }o--o{ THREAT : "caused by"
  RISK_SCENARIO }o--o{ VULNERABILITY : exploits
  RISK_SCENARIO }o--o{ APPLIED_CONTROL : "existing_applied_controls"
  RISK_SCENARIO }o--o{ APPLIED_CONTROL : "applied_controls (treatment)"
  VULNERABILITY }o--o{ ASSET : affects
  VULNERABILITY }o--o{ APPLIED_CONTROL : "mitigated by"
  RISK_SCENARIO {
    int inherent_proba
    int inherent_impact
    int inherent_level "computed"
    int current_level "computed"
    int residual_level "computed"
    enum treatment
  }
```

## 5. Scoping table (`get_iam_folder`)

| Model | Scope | Notes |
|---|---|---|
| Folder | self (parent for create) | |
| Perimeter, AppliedControl, Evidence, Asset, Vulnerability, local ReferenceControl/Threat | `folder` | domain |
| Referential from library, Role, User, FilteringLabel, GlobalSettings, StoredLibrary, LoadedLibrary | `folder` = root | |
| ComplianceAssessment, RiskAssessment | `folder` = perimeter.folder | enforced |
| RequirementAssessment | `IAM_SCOPE_FIELD = compliance_assessment` (+ denormalized folder) | |
| RequirementAssignment | `folder` = audit folder | |
| RequirementAssignmentEvent | `IAM_SCOPE_FIELD = assignment` | |
| EvidenceRevision | `folder` = evidence folder | |
| RiskScenario | `folder` = risk_assessment.folder | |
| UserGroup | `folder` (domain served) | |
| RoleAssignment | `folder` | |
| PersonalAccessToken | owner only (self-scope) | ADR-0004 |

## 6. Invariants (each is a test)

1. Exactly one `GL` folder; it has no parent.
2. Every model declares `folder` or `IAM_SCOPE_FIELD` (startup check).
3. RoleAssignment: `(user IS NULL) <> (user_group IS NULL)` — DB check constraint.
4. Library-sourced referential rows are immutable via API.
5. `ComplianceAssessment.framework` and `RiskAssessment.risk_matrix` never change after create.
6. RiskScenario levels always equal `level(p, i)` for the current matrix (property test over random p, i).
7. EvidenceRevision rows are never updated.
8. An RA is in at most one non-closed assignment.
9. Asset graph is a DAG; primary assets have no parents.
10. `ref_id` unique per (model, folder) when auto-generated.
