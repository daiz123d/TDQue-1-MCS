from django.db import models

class Book(models.Model):
    title = models.CharField(max_length=200)
    author = models.CharField(max_length=100)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    category_id = models.IntegerField(default=1)
    stock = models.IntegerField(default=0)
    description = models.TextField(blank=True)
    isbn = models.CharField(max_length=20, blank=True)
    published_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title
