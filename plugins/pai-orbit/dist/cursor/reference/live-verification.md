# Live verification of changed routes

Used by `/review security` (and `/review` when it runs the security pass). Reading code shows a route *looks* unprotected; a request shows whether it is. This is a small, opt-in check of what the diff changed, run against the user's own machine. The whole-repository version, with more probes, is the `security-scan` skill; its gotcha #15 is the stricter superset of these rules, so keep the two in step.

## 1. What can be verified live

Live verification covers every ticked check below that applies to a changed route. Everything else in the checklist stays `source only`.

| Check | Probe (reads only) | Needs |
|-------|--------------------|-------|
| Authentication required | Request the changed route with no token; expect 401/403 | nothing |
| Role guard | Request the changed route as a non-admin account; expect 403 | a second, **non-admin** throwaway account |
| Token lifetime | Decode the token the login returns; compare its expiry with the code and docs | the login exception below |
| Field exposure | Read a changed GET response; no password hashes, tokens, internal ids or fields the diff meant to hide | a logged-in token |
| Verbose errors | Send a malformed id or parameter to a changed GET route; no stack trace, file path or SQL | nothing |
| Injection differential | On a changed GET parameter, send a normal value and a single quote; compare the two responses (2 requests per parameter) | nothing |
| Headers and CORS | Read the response headers of a changed route; no wildcard origin together with credentials, framing and content-type headers present | nothing |
| Deprecated or debug route | Request a debug, docs or old-version route the diff adds or leaves reachable | nothing |

**Source only, always:** mass assignment, uploads and XML, SSRF, deserialization, secrets, CI/CD and IaC, logging, dependencies, cryptography, cloud and IAM, client-side sinks, and anything on a POST, PUT, PATCH or DELETE route.

## 2. Before asking

1. **Filter.** Keep only the checks in the table that apply to the routes in the diff. A role-guard check needs a non-admin account: if the user has only an admin account, say so in the list and mark role checks `source only` — never run it as an admin and call it a role test. If nothing is left, do not ask: record `Live verification: skipped (no probeable routes)`.
2. **Is the instance running the diff?** A probe tests whatever is running. Ask the user whether the local instance was started from the branch under review. If it was not, or they do not know, ask them to start it from the branch first. If they choose to go on, tag every live result `ran against unknown build`.
3. **Confirm host and accounts** before the first request: the host (loopback), which throwaway account, and whether a non-admin account exists.

## 3. Ask: one tick-list

Show the live checks as items of the review's single tick-list (see the review mode, "Select the checks"): each item names the check and the routes it would run on. Run only the ticked items, and only after a yes. Never run it silently, and never because a server happens to be listening.

## 4. Rules

- **Local instance only.** The target is an instance the user started on their own machine (`localhost`, `127.0.0.1` or `::1`) with synthetic data. Any other host (staging, production, third-party) is refused: check from source only.
- **Throwaway accounts only.** Accounts created only for testing, from a `credentials` file the user says they made for this, or given to you. Never a real person's account.
- **Reads only, with one login exception.** No POST, PUT, PATCH or DELETE and no test-data creation. The only POST allowed is logging in to a throwaway account on the same loopback host; use the token only on GET requests and never send credentials anywhere else.
- **Small and sequential.** One request at a time, about 30 in total. Stop on any error you do not understand.
- **A refusal is final.** If the harness blocks a request, report the block and the source-only evidence. Do not retry, re-encode or route around it.
- **No instance running, or the user says no:** skip the step and record `Live verification: skipped (<reason>)`, for example "no instance on localhost:3001" or "declined".

## 5. Report

Tag each affected finding `live-confirmed`, `live-not-reproduced` or `source only` (plus `ran against unknown build` when that applies). A finding the probe cannot reproduce is not dropped: say what was tried and keep its source-based severity until the user decides. Put the host, the accounts used and whether a non-admin account existed on the report's `Live verification:` line.
