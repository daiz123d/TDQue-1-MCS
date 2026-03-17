from django.core.management.base import BaseCommand
from api.consumers import handle_event
from api.messaging import consume

class Command(BaseCommand):
    help = 'Run event consumer for ship-service'

    def handle(self, *args, **options):
        consume('ship-service', ['shipping.reserve', 'shipping.confirm', 'shipping.cancel'], handle_event)
