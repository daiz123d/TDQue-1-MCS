# Load Test Results (Sample)

Date: 2026-03-10

Tool:
- `scripts/load_test.ps1`

Environment:
- local Docker Compose
- gateway `http://localhost:8000`
- RabbitMQ enabled

## Run A: Normal Flow

Command:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\load_test.ps1 -Requests 10
```

Observed output:
```json
{
  "timestamp": "2026-03-10 16:58:03",
  "requests": 10,
  "simulate_payment_fail": false,
  "success": 10,
  "fail": 0,
  "avg_latency_ms": 192.3,
  "p95_latency_ms": 263
}
```

## Run B: Fault Simulation (Payment Fail)

Command:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\load_test.ps1 -Requests 5 -SimulatePaymentFail
```

Observed output:
```json
{
  "timestamp": "2026-03-10 16:58:22",
  "requests": 5,
  "simulate_payment_fail": true,
  "success": 5,
  "fail": 0,
  "avg_latency_ms": 157.6,
  "p95_latency_ms": 192
}
```

Note:
- In fault simulation mode, API order creation can still return success (accepted), but saga final state becomes `failed/cancelled` as designed.
- Verify final business state via `/order/orders/` and `/payment/payments/`.
