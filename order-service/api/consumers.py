from .models import Order
from .messaging import publish_event


def log_event(level, message):
    publish_event('log.create', {
        'service': 'order-service',
        'level': level,
        'message': message
    })


def handle_event(routing_key, payload):
    order_id = payload.get('order_id')
    if not order_id:
        return

    order = Order.objects.filter(id=order_id).first()
    if not order:
        return

    if routing_key == 'payment.reserved':
        order.payment_status = 'reserved'
        order.saga_state = 'shipping_pending'
        order.save(update_fields=['payment_status', 'saga_state'])
        publish_event('shipping.reserve', {
            'order_id': order.id,
            'address': order.shipping_address,
            'simulate_fail': order.simulate_shipping_fail
        })
        log_event('INFO', f'Payment reserved for order {order.id}, shipping requested')
        return

    if routing_key == 'payment.failed':
        order.payment_status = 'failed'
        order.status = 'cancelled'
        order.saga_state = 'failed'
        order.save(update_fields=['payment_status', 'status', 'saga_state'])
        log_event('ERROR', f'Payment failed for order {order.id}, saga cancelled')
        return

    if routing_key == 'shipping.reserved':
        order.shipping_status = 'reserved'
        order.saga_state = 'inventory_pending'
        order.save(update_fields=['shipping_status', 'saga_state'])
        items = [{'book_id': i.book_id, 'quantity': i.quantity} for i in order.items.all()]
        publish_event('inventory.decrement', {
            'order_id': order.id,
            'items': items,
            'simulate_fail': order.simulate_inventory_fail
        })
        log_event('INFO', f'Shipping reserved for order {order.id}, inventory check requested')
        return

    if routing_key == 'shipping.failed':
        order.shipping_status = 'failed'
        order.payment_status = 'cancelled'
        order.status = 'cancelled'
        order.saga_state = 'failed'
        order.save(update_fields=['shipping_status', 'payment_status', 'status', 'saga_state'])
        publish_event('payment.cancel', {'order_id': order.id})
        log_event('ERROR', f'Shipping failed for order {order.id}, saga cancelled')
        return

    if routing_key == 'inventory.decremented':
        order.status = 'confirmed'
        order.saga_state = 'completed'
        order.shipping_status = 'preparing'
        order.payment_status = 'completed'
        order.save(update_fields=['status', 'saga_state', 'shipping_status', 'payment_status'])
        publish_event('payment.capture', {'order_id': order.id})
        publish_event('shipping.confirm', {'order_id': order.id})
        log_event('INFO', f'Order {order.id} confirmed')
        return

    if routing_key == 'inventory.failed':
        order.status = 'cancelled'
        order.payment_status = 'cancelled'
        order.shipping_status = 'cancelled'
        order.saga_state = 'failed'
        order.save(update_fields=['status', 'payment_status', 'shipping_status', 'saga_state'])
        publish_event('payment.cancel', {'order_id': order.id})
        publish_event('shipping.cancel', {'order_id': order.id})
        log_event('ERROR', f'Inventory failed for order {order.id}, saga cancelled')
        return
