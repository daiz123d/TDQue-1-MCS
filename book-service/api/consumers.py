import os
import random
from django.db import transaction
from .models import Book
from .messaging import publish_event

FAIL_RATE = float(os.environ.get('INVENTORY_FAIL_RATE', '0') or 0)


def handle_event(routing_key, payload):
    if routing_key != 'inventory.decrement':
        return
    order_id = payload.get('order_id')
    items = payload.get('items', [])
    simulate_fail = bool(payload.get('simulate_fail'))
    if not order_id or not items:
        return

    if simulate_fail or (FAIL_RATE > 0 and random.random() < FAIL_RATE):
        publish_event('inventory.failed', {
            'order_id': order_id,
            'reason': 'Simulated inventory failure'
        })
        return

    try:
        with transaction.atomic():
            books = {}
            for item in items:
                book_id = int(item.get('book_id'))
                qty = int(item.get('quantity', 1))
                book = Book.objects.select_for_update().get(pk=book_id)
                if book.stock < qty:
                    raise ValueError(f'Insufficient stock for book {book_id}')
                books[book_id] = (book, qty)
            for book_id, (book, qty) in books.items():
                book.stock -= qty
                book.save()
        publish_event('inventory.decremented', {'order_id': order_id})
    except Exception as exc:
        publish_event('inventory.failed', {'order_id': order_id, 'reason': str(exc)})
