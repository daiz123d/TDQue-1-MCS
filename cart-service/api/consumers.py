from .models import Cart
from .messaging import publish_event


def handle_event(routing_key, payload):
    if routing_key != 'customer.created':
        return
    customer_id = payload.get('customer_id')
    if not customer_id:
        return
    Cart.objects.get_or_create(customer_id=customer_id)
    publish_event('log.create', {
        'service': 'cart-service',
        'level': 'INFO',
        'message': f'Cart created for customer {customer_id}'
    })
