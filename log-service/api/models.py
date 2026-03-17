from django.db import models

class LogEntry(models.Model):
    LEVEL_CHOICES = [('DEBUG','DEBUG'),('INFO','INFO'),('WARNING','WARNING'),('ERROR','ERROR'),('CRITICAL','CRITICAL')]
    service = models.CharField(max_length=50)
    level = models.CharField(max_length=10, choices=LEVEL_CHOICES, default='INFO')
    message = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"[{self.level}] {self.service}: {self.message[:60]}"
