# Assignment 06 Report (Industry-Level Microservices)

## Project Scope

This project upgrades the Assignment 05 BookStore microservice system to Assignment 06 requirements.

Implemented stack:
- Django REST services (business domains)
- `auth-service` for JWT issuance/validation
- `api-gateway` (nginx) for routing + auth + RBAC + rate limiting
- RabbitMQ event bus
- Saga orchestration for distributed order transaction
- centralized logging + health/metrics endpoints

## 1) JWT Authentication Service

Implemented:
- `auth-service` endpoints:
  - `POST /auth/register/`
  - `POST /auth/login/`
  - `POST /auth/token/refresh/`
  - `GET /auth/validate/`
- JWT contains role claims: `admin`, `manager`, `staff`, `customer`, `viewer`
- default seeded users for demo and testing

## 2) API Gateway Responsibilities

Implemented in nginx gateway:
- routing to all services
- auth validation via internal auth subrequest (`/__auth`)
- role-based access by route and method
- request rate limiting (`limit_req`)

## 3) Saga Pattern

Saga orchestration is implemented in `order-service` + workers with event bus:

Success path:
1. Create order (`pending`, `payment_pending`)
2. Emit `payment.reserve`
3. On `payment.reserved`, emit `shipping.reserve`
4. On `shipping.reserved`, emit `inventory.decrement`
5. On `inventory.decremented`:
   - order -> `confirmed`, saga -> `completed`
   - emit `payment.capture`
   - emit `shipping.confirm`

Compensation path:
- `payment.failed` -> order cancelled
- `shipping.failed` -> emit `payment.cancel`, order cancelled
- `inventory.failed` -> emit `payment.cancel` + `shipping.cancel`, order cancelled

## 4) Event Bus Integration

RabbitMQ integration replaces direct REST coupling in core transactional flow:
- customer created -> cart auto-create (`customer.created`)
- order/payment/shipping/inventory via events
- centralized logs via `log.create`

## 5) Observability

Implemented:
- centralized logs (`log-service` + `log-worker`)
- every service exposes:
  - `/health/`
  - `/metrics/`

## 6) Fault Simulation

Supported on order creation payload:
- `simulate_payment_fail`
- `simulate_shipping_fail`
- `simulate_inventory_fail`

Also supported via env fail rates:
- `PAYMENT_FAIL_RATE`
- `SHIP_FAIL_RATE`
- `INVENTORY_FAIL_RATE`

## 7) Key Technical Decisions

1. RabbitMQ topic exchange (`bookstore.events`) for loose coupling.
2. Dedicated worker containers for async consumers.
3. Shared SQLite volumes for each service/worker pair to keep read/write consistency.
4. Gateway-enforced auth/rbac to keep business services simpler.

## 8) Validation Summary

Validated end-to-end:
- JWT login through gateway works.
- customer creation triggers cart auto-create.
- success saga order reaches `confirmed/completed/preparing` states.
- failure simulation results in cancelled order and failed payment state.

For quantitative sample, see `docs/LOAD_TEST_RESULTS.md`.
