# Event Feedback System

This repo covers assignment 2, and continues on from the work completed in the [Assignment 1 repo](https://github.com/xdaybreakerx/IFQ636-A1)

## Project Description

The Event Feedback System is a MERN app where event organisers create events, and open them for feedback. Attendees then leave a rating, and comments on events they went to.

This application is forked from the unit's task manager starter project.

### Roles

- **Attendee**
    - Default role for anyone who registers
    - Leaves, edits and deletes their own feedback while an event is open
    - Can request organiser access from 'My Account'
- **Organiser**
    - Creates events (with optional tags and a repeating schedule)
    - Opens and closes them for feedback
    - Views the results
- **Admin**
    - Approves or rejects organiser access requests, with an optional reason when rejecting

All roles get in-app notifications (navbar bell + Notifications page), eg.

- attendees when an event opens for feedback or their organiser request is decided
- organisers when new feedback comes in
- admins when a request is made for organiser access

## Live App

### Accessing The App

The app runs on two EC2 instances (`efs-a2-a`, `efs-a2-b`) behind an AWS Application Load Balancer (ALB).

**ALB:** `http://01e-efs-a2-323799219.ap-southeast-2.elb.amazonaws.com`

Port 80 is limited to authorised IPs (unit security rules), so the app isn't public.

### Known Deployment Limitation

- The uni provided AWS EC2 instances don't allow use of an Elastic IP, so the public IPs change whenever an instance is stopped and started. The ALB DNS name doesn't change.
- The instances are stopped when we aren't developing or testing, and are set to stop automatically at midnight daily. Merges to main while they're stopped wait in the queue and deploy once they're started again.
- After a start, the new public IPs need to be whitelisted in MongoDB Atlas, otherwise the health check returns 503 and the ALB takes the instance out of rotation.

## Setup

### Local

#### Prerequisites

Download, install and verify:

1. Node.js 22 - [install link](https://nodejs.org/en/download)

2. npm 12 - [install link](https://docs.npmjs.com/downloading-and-installing-node-js-and-npm)
    - the lock files are made with npm 12, and npm 10's `npm ci` says the frontend lock is out of sync

3. Verify installs

    ```bash
    node -v
    npm -v
    ```

4. MongoDB
    - Either locally - [install link](https://www.mongodb.com/docs/manual/installation/) or,
    - Remotely via [Atlas](https://www.mongodb.com/products/platform/atlas-database)

#### Steps

1. Clone the repo, and install packages

    ```bash
    git clone https://github.com/ifq636-tp42026-group01e/A2-event-feedback-system.git
    cd A2-event-feedback-system
    npm run install-all
    ```

2. Create `backend/.env` by copying `backend/.env.example` and fill in:

- `MONGO_URI` - your Mongo connection string
- `JWT_SECRET` - a random long string
    - or generate:
        ```bash
        openssl rand -base64 32
        ```
- `PORT` - default `5001` - the frontend proxies to this
- `ORGANISER_*`, `ATTENDEE_*`, `ADMIN_*` - logins for the seed data (`*_NAME` is optional)

3.  Seed the database

    **WARNING**

    The seed functions fully drop the existing database - do not use in prod

    ```bash
    npm run reset --prefix backend
    ```

    This seeds one organiser, one attendee and one admin, plus example events, feedback and organiser requests.

    **INFO**

    New accounts made through the register page are attendees. An attendee becomes an organiser by requesting access from My account, and an admin approving it on the Requests page. The admin account only comes via the seed data.

4.  Run the app (backend and frontend)

    ```bash
    npm run dev
    ```

5.  Access the app

- frontend: http://localhost:3000
- backend: http://localhost:5001/api

### Tests

The API tests are provided via Postman through `postman/collections/`. They need a freshly seeded database. The tests hit the rate limit, so once complete the backend needs to be restarted OR the rate limit timer (15 minutes) must expire.

Backend unit tests with Mocha (these uses Sinon, so no database is needed):

```bash
npm test --prefix backend
```

Formatting is checked with Prettier from the root:

```bash
npm run format:check
```

Test results, and the notification performance write up are in `/docs/test-results`

## CI/CD

The main branch is protected, with PRs requiring approval and passing tests.

Pull requests run the backend tests, an `npm audit` check and a secret scan (`.github/workflows/ci.yml`), and `main` can't be merged into unless those pass.

Merges to `main` deploy automatically to both instances with GitHub Actions (`.github/workflows/cd.yml`).

### How a deploy works

The deploy job runs on a self-hosted GitHub runner on each instance, one instance at a time:

1. Check out `main`, set up Node 22, npm 12 and pm2
2. Write `backend/.env` from the `PROD_MONGO_URI` and `PROD_JWT_SECRET` repo secrets
3. `npm ci` and start or restart the backend in pm2
4. `npm ci`, build the frontend, copy the build to `~/efs-a2-frontend` and start or restart it in pm2
5. Check `/api/health` through nginx, print `pm2 status`, then `pm2 save`

The second instance only deploys after the first passes its health check, so the ALB always has a healthy instance. If the first fails, the second is cancelled and keeps running the previous version.

## Architecture

The app keeps the starter project's MVC structure, with React and Tailwind on the frontend.

![System Diagram](docs/diagrams/exports/system-design.drawio.png)

### Notifications

When feedback is submitted, the event organiser is notified separately, so the attendee does not have to wait. The feedback controller only publishes an event; it does not know which classes create or send the notification.

```
submitFeedback
    -> EventBus.getInstance().publish('feedback.submitted') (Observer + Singleton)
        -> NewFeedbackSubscriber.update()
            -> NotificationFactory.create('feedback.new') (Factory)
            -> RetryingSender  -> LoggingSender -> InAppSender (Decorator)
                -> Notification saved in MongoDB
```

- Publishing is fire-and-forget, so notification failure never affects the feedback response.
- Payload contains no attendee details, so anonymous feedback stays anonymous.
- Register subscribers: add an `[eventName, SubscriberClass]` row to `SUBSCRIPTIONS`in `backend/events/registerSubscribers.js` (subscriber class lives in `backend/events/subscribers`)
- To add a notification type (FR-N6 is a full example):
    1. Add an event name to `backend/events/eventNames.js`
    2. Add a notification type constant to `backend/notifications/notificationTypes.js`
    3. Add a notification class in `backend/notifications/types/` that extends `BaseNotification` and implements `getRecipient()`, `getType()` and `buildMessage()`
    4. Add one entry to the map in `backend/notifications/NotificationFactory.js`
    5. Add a subscriber in `backend/events/subscribers/` that creates the notification through the factory and sends it
    6. Add one row to `SUBSCRIPTIONS` in `backend/events/registerSubscribers.js`
    7. Publish the event from the controller, fire-and-forget (`.catch` plus `try/catch`), only after the action has fully succeeded

### Backend

The backend is split into models, controllers, and routes.

- **Models:** `User` (role is `admin`, `organiser` or `attendee`), `Event` (status `draft` / `open` / `closed`, plus tags and an optional repeating schedule), `OrganiserRequest` (status `pending` / `approved` / `rejected`), `Feedback` (linked to an event and a user), `Notification` (linked to the user it's for).
- **Routes:** `/api/auth`, `/api/events`, `/api/feedback`, `/api/health` (for ALB), `/api/notifications`, `/api/organiser-requests`
- **Middleware:** `protect` checks the JWT, `requireRole` limits a route to one role, and rate limiters cap requests per IP (stricter on login/register).

### Frontend

The React frontend stores the logged in user in Context and uses `ProtectedRoute` to stop users opening other roles pages. User tokens are stored in local storage. The unread notification count for the navbar bell is kept in its own `NotificationContext`.

### Deployment

The ALB sends requests to whichever instance is passing its `/api/health` check. On each instance nginx serves on port 80. `/api` requests are sent to the Express backend on port 5001, everything else is sent to the React build on port 3000. Both run under pm2.

## Known Limitations

- HTTP only, no HTTPS or domain name.
- The admin account can only be created through the seed script.
- Editing or cancelling a single session of a repeating event is only in the API (`PATCH /api/events/:id/recurring-session`).
    - The UI for it was started but is commented out in `frontend/src/pages/MyEvents.jsx`, as it wasn't finished in time.
- Automated tests only cover the backend (Mocha unit tests plus the Postman collection), and the Postman collection is run manually rather than in CI. There are no frontend tests.
- The frontend still uses Create React App rather than Vite. The remaining `npm audit` alerts are in the build tooling only.
