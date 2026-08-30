from django.db import models

class Item(models.Model):
    title = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    completed = models.BooleanField(default=False)
    location = models.CharField(max_length=50, default='south') # e.g., 'south', 'north', 'ckto'

    def __str__(self):
        return f"[{self.location.upper()}] {self.title}"