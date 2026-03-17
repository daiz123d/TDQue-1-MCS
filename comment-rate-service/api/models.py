from django.db import models

class Comment(models.Model):
    book_id = models.IntegerField()
    customer_id = models.IntegerField()
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Comment(book={self.book_id}, customer={self.customer_id})"


class Rating(models.Model):
    book_id = models.IntegerField()
    customer_id = models.IntegerField()
    stars = models.IntegerField(choices=[(i, i) for i in range(1, 6)])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('book_id', 'customer_id')

    def __str__(self):
        return f"Rating(book={self.book_id}, customer={self.customer_id}, stars={self.stars})"
