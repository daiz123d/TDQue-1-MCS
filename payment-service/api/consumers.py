import os
import random
from decimal import Decimal
from .models import Payment
from .messaging import publish_event

FAIL_RATE = float(os.environ.get('PAYMENT_FAIL_RATE', '0') or 0)


def handle_event(routing_key, payload):
    if routing_key == 'payment.reserve':
        order_id = payload.get('order_id')
        amount = payload.get('amount', 0)
        method = payload.get('method', 'online')
        simulate_fail = bool(payload.get('simulate_fail'))
        if not order_id:
            return

        if simulate_fail or (FAIL_RATE > 0 and random.random() < FAIL_RATE):
            Payment.objects.create(order_id=order_id, amount=Decimal(amount), method=method, status='failed')
            publish_event('payment.failed', {'order_id': order_id, 'reason': 'Simulated payment failure'})
            publish_event('log.create', {
                'service': 'payment-service',
                'level': 'ERROR',
                'message': f'Payment reserve failed for order {order_id}'
            })
            return

        Payment.objects.create(order_id=order_id, amount=Decimal(amount), method=method, status='reserved')
        publish_event('payment.reserved', {'order_id': order_id})
        publish_event('log.create', {
            'service': 'payment-service',
            'level': 'INFO',
            'message': f'Payment reserved for order {order_id}'
        })
        return

    if routing_key == 'payment.capture':
        order_id = payload.get('order_id')
        if not order_id:
            return
        Payment.objects.filter(order_id=order_id).update(status='completed')
        publish_event('log.create', {
            'service': 'payment-service',
            'level': 'INFO',
            'message': f'Payment captured for order {order_id}'
        })
        return

    if routing_key == 'payment.cancel':
        order_id = payload.get('order_id')
        if not order_id:
            return
        Payment.objects.filter(order_id=order_id).update(status='cancelled')
        publish_event('log.create', {
            'service': 'payment-service',
            'level': 'WARNING',
            'message': f'Payment cancelled for order {order_id}'
        })
        return
