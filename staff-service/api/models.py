from django.db import models

class Staff(models.Model):
    ROLE_CHOICES = [('cashier', 'Cashier'), ('warehouse', 'Warehouse'), ('support', 'Support')]
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, blank=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='cashier')
    department = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
