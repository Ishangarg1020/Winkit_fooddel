# Winkit · Food ordering and live order updates

> A customer places a dinner order. Kitchen staff can update its progress in the admin portal, and the customer can follow those changes from a separate screen.

Customers can browse dishes, create orders, check their status and leave reviews. An admin portal supports menu changes, order assignment, status updates and analytics. The pages use the **FOODFOOD** display name.

| Component | Responsibility |
| --- | --- |
| [Public pages](backend/public) | Menu search, customer account and admin screens |
| [Express routes](backend/src/routes) | Food items, user accounts, orders and reviews |
| [MongoDB setup](backend/src/config/db.js) | Connect to the database and load the sample catalog |
| [Socket.IO](backend/src/config/socket.js) | Deliver order events to customer and admin views |

This is a development project. Use fictional orders and local test accounts. Review socket authorization and upload handling before opening the service to outside traffic.

## Run locally

Start a disposable MongoDB instance and use a current Node.js LTS release.

```sh
cd backend
npm ci
cp .env.example .env
```

Set a fresh random `JWT_SECRET` in `.env`. The default local MongoDB database is `foodfood`. Google sign-in requires a separate client ID. Set both admin variables only for an isolated demo account. Startup can promote an existing matching address and reset its password, so clear those variables after the first setup.

Run `npm start`, then open [the menu](http://localhost:3001/menu.html), [customer portal](http://localhost:3001/customer-new.html) or [admin portal](http://localhost:3001/admin-new.html). The API index is at [localhost:3001/api](http://localhost:3001/api).

**Demo path.** Submit one order as a customer. Open the admin portal in a separate browser profile, update that order and compare the customer status before and after refreshing.

## Future scope

**First milestone.** Make order updates reliable across reconnects. Authenticate each socket, authorize every room on the server and replay only the signed-in customer’s missed events. Test with two customers and a disconnected phone.

### Ordering together

- [ ] **Shared checkout** — Give each diner a private link to add items, then freeze the cart before totals are calculated.
- [ ] **Meal budget** — Suggest combinations that stay under a chosen amount after fees, tax and delivery.
- [ ] **Substitution rules** — Ask whether each unavailable item can be swapped, removed or sent back for approval.
- [ ] **Repeat an order** — Rebuild yesterday’s basket and highlight price changes or sold-out dishes before confirmation.

### Restaurant operations

- [ ] **Kitchen queue** — Group dishes by station and send a ticket to packing only when every component is ready.
- [ ] **Prep-time estimates** — Compare predicted and actual preparation times by dish and time of day, showing an honest range.
- [ ] **Delivery batching** — Combine nearby drop-offs only when both estimated arrival times stay within their promised windows.
- [ ] **Waste reduction** — Offer limited end-of-day pickup bundles and report unsold inventory by category.

### Trust and reliability

- [ ] **Safe retries** — Give each checkout an idempotency key so a double tap creates one order.
- [ ] **Order ledger** — Keep who changed a status, the previous state and a timestamp, with rules for allowed transitions.
- [ ] **Verified reviews** — Accept one review per fulfilled order and give customers a visible dispute process.
- [ ] **Service dashboard** — Track failed checkouts, stale order states and reconnect delays with synthetic test orders.

### AI ideas for future development

- [ ] **Order delay alerts** — Predict dispatch delays from the current queue, dish mix and recent kitchen times. Send an estimate only when the delay is likely to affect the promised window.
- [ ] **Kitchen demand forecast** — Forecast quantities by dish and hour from previous orders. Compare the estimate with actual demand so the chef can adjust tomorrow’s prep.
- [ ] **Review analysis** — Group feedback by dish and issue, such as cold fries or missing sides. Show trends per hundred orders and link back to individual reviews for staff to check.
- [ ] **Order support assistant** — Answer “Where is my order?” from the signed-in customer’s latest recorded events. Show the update time, and offer a staff handoff if tracking is stale.

**How to test the first prototype.** Replay a day of fictional orders and compare the delay model with a simple average by dish. Track both minutes of error and how many unnecessary alerts customers would receive.
