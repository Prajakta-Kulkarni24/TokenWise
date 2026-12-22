# TESTING DOCUMENTATION

## Project: TokenWise

## Testing Objectives

The purpose of testing TokenWise is to check whether workload inputs, cost calculations, workload management, and AI-assisted parsing behave as expected.

## Manual Test Cases

| Test ID | Test Scenario | Expected Result |
|---|---|---|
| TC-01 | Open the application | Homepage loads successfully |
| TC-02 | Enter workload details | Input values are accepted |
| TC-03 | Calculate workload cost | Estimated cost is displayed |
| TC-04 | Compare model costs | Available model estimates are displayed |
| TC-05 | Save a workload | Workload is stored in the application |
| TC-06 | Edit a workload | Updated values are reflected |
| TC-07 | Remove a workload | Selected workload is removed |
| TC-08 | Refresh the page | Locally saved workloads remain available |
| TC-09 | Switch theme | Selected theme is applied |
| TC-10 | Use AI workload parsing | Parsing result or fallback behavior is displayed |

## Testing Status

The table above defines the manual test scenarios. Test results must be filled in after running each scenario.

| Test ID | Actual Result | Status |
|---|---|---|
| TC-01 to TC-10 | To be verified | Pending |

## Error Handling

Testing should also cover:
- Empty or invalid workload inputs.
- Unavailable AI API.
- Invalid API responses.
- Missing environment-variable configuration.
- Browser refresh and localStorage behavior.

## Limitations

This document describes the planned manual test cases. It does not claim that automated testing or all test scenarios have been completed.
