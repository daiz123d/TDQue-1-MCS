from django.core.management.base import BaseCommand
from api.consumers import handle_event
from api.messaging import consume

class Command(BaseCommand):
    help = 'Run event consumer for order-service'

    def handle(self, *args, **options):
        consume('order-service', [
            'payment.reserved',
            'payment.failed',
            'shipping.reserved',
            'shipping.failed',
            'inventory.decremented',
            'inventory.failed'
        ], handle_event)
