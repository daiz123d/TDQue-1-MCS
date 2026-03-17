# BookStore Microservice (Assignment 05 + 06)

This project now includes both:
- Assignment 05: academic microservice decomposition with DRF + Docker Compose
- Assignment 06: industry-style upgrades (JWT auth, API gateway validation, Saga, RabbitMQ event bus, observability, fault simulation)

## Services

Core business services:
- `customer-service` (8001)
- `staff-service` (8002)
- `manager-service` (8003)
- `catalog-service` (8004)
- `book-service` (8005)
- `cart-service` (8006)
- `order-service` (8007)
- `ship-service` (8008)
- `payment-service` (8009)
- `comment-rate-service` (8010)
- `recommender-service` (8011)
- `log-service` (8012)

Platform services:
- `auth-service` (8020): JWT + role claims
- `api-gateway` (8000): routing, token validation, RBAC, rate limit
- `rabbitmq` (5672, management 15672): event bus
- `*-worker` services: Saga/event consumers

## Assignment 06 Features Implemented

1. JWT authentication service
- `auth-service` issues JWT access/refresh tokens
- token contains role claims (`admin/manager/staff/customer/viewer`)

2. API gateway responsibilities
- path-based routing
- auth validation via subrequest to `auth-service`
- role-based access control by route + HTTP method
- rate limiting with `limit_req`

3. Saga orchestration for order
- order flow:
  1. create order (`pending`)
  2. reserve payment (`payment.reserve`)
  3. reserve shipping (`shipping.reserve`)
  4. decrement inventory (`inventory.decrement`)
  5. confirm order (`confirmed`) + capture payment + confirm shipping
- compensation on failure:
  - payment failure: cancel order
  - shipping failure: cancel payment + cancel order
  - inventory failure: cancel payment + cancel shipping + cancel order

4. Event bus integration (RabbitMQ)
- direct coupling replaced by events in critical flows:
  - customer created -> cart auto-create
  - order saga events for payment/shipping/inventory
  - centralized logs via `log.create` events

5. Observability
- centralized logging through `log-service`
- `health/` and `metrics/` endpoints on all services

6. Fault simulation
- per order flags:
  - `simulate_payment_fail`
  - `simulate_shipping_fail`
  - `simulate_inventory_fail`
- plus env fail rates:
  - `PAYMENT_FAIL_RATE`, `SHIP_FAIL_RATE`, `INVENTORY_FAIL_RATE`

## Run

```bash
cd bookstore-microservice
docker compose up --build -d
```

Open frontend:
- `http://localhost:8000/`

RabbitMQ dashboard:
- `http://localhost:15672/` (`guest/guest`)

## Demo Accounts

Default users are seeded in `auth-service`:
- `admin / admin123`
- `manager / manager123`
- `staff / staff123`
- `viewer / viewer123`
- `customer / customer123`

## Auth APIs

Via gateway:
- `POST /auth/register/`
- `POST /auth/login/`
- `POST /auth/token/refresh/`
- `GET /auth/validate/`

## Assignment 05 Functional Flows

- Customer registration auto-creates cart (event-driven)
- Staff/admin can manage books
- Customer can create orders, and order triggers payment/shipping/inventory flow
- Customer can rate/comment books

## Assignment 06 Saga Test Payload

Example order with payment failure simulation:

```json
{
  "customer_id": 1,
  "total_price": 100000,
  "shipping_address": "HN",
  "payment_method": "online",
  "simulate_payment_fail": true,
  "items": [
    {"book_id": 1, "book_title": "Clean Code", "price": 100000, "quantity": 1}
  ]
}
```

## Seed Data

The seeder now authenticates with JWT first:

```powershell
.\seed_data.ps1
```

Optional credentials via env:
- `SEED_AUTH_USER`
- `SEED_AUTH_PASS`

## Health / Metrics

All services expose:
- `/health/`
- `/metrics/`

Through gateway examples:
- `/book/health/`
- `/order/metrics/`
- `/log/health/`

## Load Test

A simple load test script is provided at:
- `scripts/load_test.ps1`

See:
- `docs/ASSIGNMENT06_REPORT.md`
- `docs/LOAD_TEST_RESULTS.md`
