from django.core.management.base import BaseCommand
from api.consumers import handle_event
from api.messaging import consume

class Command(BaseCommand):
    help = 'Run event consumer for log-service'

    def handle(self, *args, **options):
        consume('log-service', ['log.create'], handle_event)
