from django.core.management.base import BaseCommand
from api.consumers import handle_event
from api.messaging import consume

class Command(BaseCommand):
    help = 'Run event consumer for payment-service'

    def handle(self, *args, **options):
        consume('payment-service', ['payment.reserve', 'payment.capture', 'payment.cancel'], handle_event)
