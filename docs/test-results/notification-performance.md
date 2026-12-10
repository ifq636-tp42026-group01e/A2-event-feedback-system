# Notification performance (NFR-N2, IFQ636A2-9)

AC1 tests that a notification is created within 2 seconds of its trigger timed with curl (one feedback submit: 523 ms). ApacheBench was used to measure the unread-count speed of 50 users requesting their unread count at the same time (AC2). Tests were performed on 10/12/2026, Jira ticket: [IFQ636A2-9](https://xandersalathe.atlassian.net/browse/IFQ636A2-9).

## Acceptance criteria and results

| AC  | Target                                                 | Result                                        | Met?                       |
| --- | ------------------------------------------------------ | --------------------------------------------- | -------------------------- |
| AC1 | Notification created within 2 s of its trigger         | 523 ms                                        | ✅                         |
| AC2 | `unread-count` p95 under 200 ms at 50 concurrent users | 1,155 ms (Atlas free tier); 497 ms (local DB) | ❌ Not in this environment |
| AC3 | Verified with ApacheBench                              | ApacheBench 2.3 used for AC2                  | ✅                         |

## Test runs

| Run | Database      | Users (-c) | Requests (-n) | Endpoint     | Requests/s | p95      | What it shows                                                                                                                                      |
| --- | ------------- | ---------- | ------------- | ------------ | ---------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Atlas free    | 50         | 400           | unread-count | 49.53      | 1,311 ms | Baseline on a freshly reset database (frontend also running): fails AC2                                                                            |
| 2   | Atlas free    | 1          | 50            | unread-count | 24.29      | 51 ms    | 1 user, no queueing: p95 51 ms, under the target. Shows Run 1's delay is queueing (not AC2's 50-user condition)                                    |
| 3   | Atlas free    | 50         | 400           | unread-count | 49.62      | 1,155 ms | Repeating Run 1 with the backend only (frontend stopped): same result, so the frontend wasn't the cause                                            |
| 4   | Local MongoDB | 50         | 400           | unread-count | 136.12     | 497 ms   | Without the Atlas cap, throughput nearly triples, but p95 is still over 200 ms                                                                     |
| 5   | Local MongoDB | 1          | 50            | unread-count | 157.44     | 13 ms    | Repeating Run 2 with local DB running: p95 13 ms, so the request itself is light; most of Run 2's 51 ms was the network trip to Atlas              |
| 6   | Local MongoDB | 50         | 400           | /api/health  | 1,162.79   | 53 ms    | A route with no login and no database: over 1,100 requests/s, so Express and the VM are fine; the limit is per-request work on the single CPU core |

## Test environment

- Ubuntu VM with 1 CPU core (`nproc`)
- Backend only on port 5001 (frontend stopped from Run 2 onwards)
- Node.js with mongoose 9.13.3
- ApacheBench 2.3
- Rate limiter: 500 requests per IP per 15 minutes on notification routes, so each run uses 400 requests and the backend is restarted between runs.
- MongoDB Atlas free tier (AWS Sydney, MongoDB 8.0): Runs 1-3
- Local MongoDB 8 in Docker on the same VM: Runs 4-6

## How to reproduce

1. Install ApacheBench: `sudo apt install apache2-utils` (check with `ab -V`).
2. Start the backend only, from the project root: `npm run dev --prefix backend`.
3. Log in as the organiser to get a token, e.g.
   `curl -s -X POST http://localhost:5001/api/auth/login -H "Content-Type: application/json" -d '{"email":"<email>","password":"<password>"}'`
   and copy the `token` from the reply into a shell variable `TOKEN`.
4. Run the benchmark (restart the backend first with `rs`, so the rate limiter starts from zero):
   `ab -n 400 -c 50 -H "Authorization: Bearer $TOKEN" http://localhost:5001/api/notifications/unread-count`
5. Read **Requests per second** and the **95%** line of the output.

**Local MongoDB comparison (Runs 4–6):**

6. Install Docker: `sudo apt install docker.io` (check with `sudo systemctl is-active docker`).
7. Start MongoDB 8: `sudo docker run -d --name perf-mongo -p 127.0.0.1:27017:27017 mongo:8`
8. Seed it and start the backend against it (for that command only; `.env` is unchanged):

```bash
MONGO_URI=mongodb://127.0.0.1:27017/<db-name> npm run reset --prefix backend
MONGO_URI=mongodb://127.0.0.1:27017/<db-name> npm run dev --prefix backend
```

9. Log in again (step 3; the local DB has different user ids) and repeat step 4.
10. Clean up afterwards: `sudo docker rm -f perf-mongo`.

## Analysis

- **Single requests are fast:** Single request performance meets the target: 13-51 ms, far under 200 ms.
- **Cause 1: Atlas free tier (database limit)** The first limit was the cap Atlas imposed on the free tier. Because the MongoDB cluster allows only 100 database operations per second, each `unread-count` request needs 2 database operations (load the user and count the notifications) so at most 50 requests per second are served. In each run 50 users sent 400 requests in total which is 800 database operations; at 100 per second the run takes about 8 seconds, Run 1 took 8.08 seconds. This means extra operations queue for about a second that is why p95 was 1,155-1,311 ms for Run 1-3. ([MongoDB docs](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/))

- **Cause 2: one CPU core (processing limit)** With a local MongoDB (in Docker), without the Atlas limit (Runs 4-6), throughput improved significantly, 49.6 -> 136 requests/s and p95 fell from 1,155 to 497 ms, still above the 200 ms target. This was due to the fact that a single CPU core is shared between Node.js and MongoDB which caps the bell route (`unread-count`) at about 140-160 requests per second. This is in line with Little's Law, the queueing time, 50 ÷ 136 ≈ 0.37 s, matching Run 4 measured mean time per request of **367 ms**. On the same VM, `/api/health` (no login, no database) reached 1,163 requests/s (Run 6), so the server itself is fast; the limit is the work each `unread-count` request needs (token check, user lookup, count) on the one core (`nproc` = 1).

- **Note on the test itself:** `ab -c 50` keeps 50 requests going non-stop: each user sends the next request the moment the last one finishes. That is a heavier load than a real-world scenario, where 50 users refresh the bell now and then, so these results are a worst case.

## AC1 method

- On a freshly reset database; Trigger: an attendee submitting feedback -> create organiser's notification (FR-N2).
- Feedback model has no timestamps (`createdAt` is `undefined`), so the trigger time came from the client clock (curl).
- First attempt returned a 404 'Event not found', the API expects `eventId` not `event` (`submitFeedback` destructures eventId from the request body).
- The second attempt with the correct field name (`eventId`); it took 523 ms; notification was saved at about the time the response arrived (fire-and-forget, NFR-N1).

## Limitations and future work

- A paid Atlas tier (e.g. Flex, 500 ops/s): removes the free-tier cap
- The database on a separate host (as in production with EC2 + Atlas): Node gets the CPU to itself
- More CPU cores for the app server (may be reallocating more core to the VM from the actual computer)
- `.lean()` on the user lookup in `protect`: less work per request
- An index on notifications (`recipient` + `read`): keeps the count fast as the data grows
- A configurable rate limit (env var) for load tests.

## Evidence (screenshots)

**AC2 – 50 concurrent users, Atlas free tier (Run 3):** 49.62 requests/s, p95 1,155 ms, 0 failed.

![ApacheBench, 50 users, Atlas free tier](ab-atlas-50-users.png)

**AC2 – 50 concurrent users, local MongoDB (Run 4):** 136.12 requests/s, p95 497 ms, 0 failed.

![ApacheBench, 50 users, local MongoDB](ab-local-50-users.png)

**AC1 – feedback submit to organiser notification:** 201 Created; notification created 523 ms after the request.

![AC1 timing: POST 201, 523 ms](ac1-trigger-timing.png)
