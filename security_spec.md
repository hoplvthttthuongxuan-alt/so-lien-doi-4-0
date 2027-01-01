# Security Specification – Sổ Liên Đội 4.0 (Liên đội Trường Tiểu học Thường Xuân)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false`).
2. **Verified Identity & Server Timestamps**: All writes require `request.auth != null && request.auth.token.email_verified == true` and enforce `request.time` on `createdAt`/`updatedAt`.
3. **RBAC Authority Isolation**: Roles (`admin`, `bgh`, `tpt`, `gvcn`, `bch`, `sao_do`) are stored in `/users/{uid}` and cannot be self-assigned or elevated by non-admins. Bootstrapped admin is strictly `hoplv.thttthuongxuan@gmail.com` with `email_verified == true`.
4. **Student PII Protection**: `/students/{studentId}` is strictly inaccessible to unauthenticated users, `sao_do`, and `bch`. `gvcn` can only read/write students belonging to classes in their `assignedClassIds`.
5. **User PII Split Collection**: Contact email/phone are isolated under `/users/{userId}/private/{docId}` and readable only by owner or admin.
6. **Competition Score Workflow Integrity**: `sao_do` may only create/update `competitionScores` with `status in ['draft', 'submitted']`. Only `admin`, `bgh`, or `tpt` may set `status == 'approved'`. Once `status == 'approved'`, non-admins/non-TPT cannot alter the record.
7. **Immutable Audit Trail**: `/auditLogs/{logId}` is append-only (`allow update: if false; allow delete: if isAdmin();`) and `actorUid` must equal `request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation**: Non-admin user creates `/users/{uid}` with `role: "admin"` -> DENIED.
2. **Self-Role Upgrade**: `gvcn` updates own `/users/{uid}` changing `role` to `"tpt"` -> DENIED.
3. **Shadow Field Injection**: Creating a `ClassRoom` with extra ghost field `isVerified: true` -> DENIED (`hasOnly`).
4. **Email Spoofing**: Unverified token (`email_verified: false`) with admin email attempting write -> DENIED.
5. **PII Blanket Read**: `sao_do` attempting `get` or `list` on `/students` -> DENIED.
6. **Cross-Class Student Access**: `gvcn` assigned to `class_3A` attempting to update student in `class_5B` -> DENIED.
7. **User Private PII Leak**: User B reading `/users/userA/private/info` -> DENIED.
8. **Score Self-Approval**: `sao_do` creating `competitionScores` with `status: "approved"` -> DENIED.
9. **Terminal State Tampering**: `sao_do` modifying an already `approved` `competitionScores` document -> DENIED.
10. **ID Poisoning**: Creating document with 500-char invalid ID containing spaces/slashes -> DENIED (`isValidId`).
11. **Value Poisoning / Oversized Payload**: Setting `student.fullName` to 5,000-char string -> DENIED (`.size()` cap).
12. **Audit Log Tampering**: Staff user updating or deleting an entry in `/auditLogs/{logId}` -> DENIED.
