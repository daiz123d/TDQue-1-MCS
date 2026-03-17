from .models import LogEntry


def handle_event(routing_key, payload):
    if routing_key != 'log.create':
        return
    service = payload.get('service', 'unknown')
    level = payload.get('level', 'INFO')
    message = payload.get('message', '')
    LogEntry.objects.create(service=service, level=level, message=message)
