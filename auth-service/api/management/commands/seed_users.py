from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model

class Command(BaseCommand):
    help = 'Seed default users for demo'

    def handle(self, *args, **options):
        User = get_user_model()
        defaults = [
            {'username': 'admin', 'password': 'admin123', 'role': 'admin', 'display_name': 'Admin'},
            {'username': 'manager', 'password': 'manager123', 'role': 'manager', 'display_name': 'Manager'},
            {'username': 'staff', 'password': 'staff123', 'role': 'staff', 'display_name': 'Staff'},
            {'username': 'customer', 'password': 'customer123', 'role': 'customer', 'display_name': 'Customer'},
            {'username': 'viewer', 'password': 'viewer123', 'role': 'viewer', 'display_name': 'Viewer'},
        ]
        created = 0
        for data in defaults:
            if User.objects.filter(username=data['username']).exists():
                continue
            user = User(username=data['username'], role=data['role'], display_name=data['display_name'])
            user.set_password(data['password'])
            user.save()
            created += 1
        self.stdout.write(f"Seeded users: {created}")
