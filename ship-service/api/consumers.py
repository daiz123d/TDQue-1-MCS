import os
import random
from .models import Shipment
from .messaging import publish_event

FAIL_RATE = float(os.environ.get('SHIP_FAIL_RATE', '0') or 0)


def handle_event(routing_key, payload):
    if routing_key == 'shipping.reserve':
        order_id = payload.get('order_id')
        address = payload.get('address', '')
        simulate_fail = bool(payload.get('simulate_fail'))
        if not order_id:
            return

        if simulate_fail or (FAIL_RATE > 0 and random.random() < FAIL_RATE):
            publish_event('shipping.failed', {'order_id': order_id, 'reason': 'Simulated shipping failure'})
            publish_event('log.create', {
                'service': 'ship-service',
                'level': 'ERROR',
                'message': f'Shipping reserve failed for order {order_id}'
            })
            return

        shipment = Shipment.objects.create(order_id=order_id, address=address, status='reserved')
        publish_event('shipping.reserved', {'order_id': order_id, 'shipment_id': shipment.id})
        publish_event('log.create', {
            'service': 'ship-service',
            'level': 'INFO',
            'message': f'Shipping reserved for order {order_id}'
        })
        return

    if routing_key == 'shipping.confirm':
        order_id = payload.get('order_id')
        if not order_id:
            return
        Shipment.objects.filter(order_id=order_id).update(status='preparing')
        publish_event('log.create', {
            'service': 'ship-service',
            'level': 'INFO',
            'message': f'Shipping confirmed for order {order_id}'
        })
        return

    if routing_key == 'shipping.cancel':
        order_id = payload.get('order_id')
        if not order_id:
            return
        Shipment.objects.filter(order_id=order_id).update(status='cancelled')
        publish_event('log.create', {
            'service': 'ship-service',
            'level': 'WARNING',
            'message': f'Shipping cancelled for order {order_id}'
        })
        return
