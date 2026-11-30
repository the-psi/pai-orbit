# Live verification of changed routes

Used by `/review security` (and `/review` when it runs the security pass) after the checklist. Reading code shows a route *looks* unprotected; a request shows whether it is. This is a small, opt-in check of the routes in the diff, on the user's own machine. The whole-repository version, with more probes, is the `security-scan` skill; its gotcha #15 is the stricter superset of these rules, so keep the two in step.

## 1. Filter: what can be probed at all

From the routes the diff adds or changes, keep only those this check is allowed to probe:
- **Keep:** read routes (GET, HEAD) and any route where the question is "does an unauthenticated or low-privilege request get 401/403 or leak a field?".
- **Drop:** POST, PUT, PATCH and DELETE routes. They are checked from source only and marked `source only`.
- If nothing is left, do not ask. Record `Live verification: skipped (no probeable routes)` and stop.

## 2. Ask: show the list, let the user tick it

Show the filtered list with what each probe would check, and ask once:

> "Live verification is available for these changed routes. Tick the ones to run, or say no. Changed routes that change data are checked from source only."
>
> - [ ] `GET /api/games` — does it return 401 without a token?
> - [ ] `GET /api/games/:id` — does a low-privilege account get 403?

Run only the ticked items, and only after a yes. Never run it silently, and never because a server happens to be listening.

## 3. Rules

- **Local instance only.** The target is an instance the user started on their own machine (`localhost`, `127.0.0.1` or `::1`) with synthetic data. Any other host (staging, production, third-party) is refused: check from source only.
- **Throwaway accounts only.** An account created only for testing, from a `credentials` file the user says they made for this, or one they give you. Never a real person's account. Confirm the host and account with the user before the first request.
- **Reads only.** No POST, PUT, PATCH or DELETE and no test-data creation.
- **Small and sequential.** One request at a time, about 30 in total. Stop on any error you do not understand.
- **A refusal is final.** If the harness blocks a request, report the block and the source-only evidence. Do not retry, re-encode or route around it.
- **No local instance, or the user says no:** skip the step and record `Live verification: skipped (<reason>)`.

## 4. Report

Tag each affected finding `live-confirmed`, `live-not-reproduced` or `source only`. A finding the probe cannot reproduce is not dropped: say what was tried and keep its source-based severity until the user decides. Put the host and account on the report's `Live verification:` line.
