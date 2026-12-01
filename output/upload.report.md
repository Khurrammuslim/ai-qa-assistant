# Test generation report: upload

Status: PASS

- Feature: Profile picture upload
- Test cases: 8 (positive 3, negative 3, edge 2); matches request: yes
- Attempts: 1 | Time: 2511 ms

## Rubric score
- Result: PASS
- Trace: 100% | Coverage: 100%
- Missing: none
- Invented: none
- Assumptions ok: yes

## Requirement traceability
| Criterion | Tests |
| --- | --- |
| Allowed formats are JPG and PNG. | TC-002, TC-004, TC-006 |
| Maximum file size is 2 MB. | TC-007, TC-008 |
| A file that is too large shows "File is too large (max 2 MB)". | TC-005 |
| A file with a wrong format shows "Only JPG and PNG are allowed". | TC-002, TC-004, TC-006 |
| After upload the new picture is shown on the profile page immediately. | TC-001 |
| The user can remove the picture and the default avatar is shown again. | TC-003 |

Uncovered criteria: 0

## Test cases
| ID | Type | Priority | Title |
| --- | --- | --- | --- |
| TC-001 | positive | P1 | Upload valid JPG profile picture |
| TC-002 | positive | P1 | Upload valid PNG profile picture |
| TC-003 | positive | P2 | Remove profile picture to show default avatar |
| TC-004 | negative | P1 | Upload file with wrong format shows error message |
| TC-005 | negative | P1 | Upload file that is too large shows error message |
| TC-006 | negative | P2 | Upload file with unsupported text format |
| TC-007 | edge | P1 | Upload profile picture with exact boundary file size of 2 MB |
| TC-008 | edge | P1 | Upload profile picture just beyond the file size limit |

## Assumptions
- What is the exact URL or route of the profile page?
- What image format is used for the default avatar?
- Where is the upload and remove picture control located in the UI?

## Files
- Suite: output/upload.suite.json
- Spec: generated/upload.spec.ts
