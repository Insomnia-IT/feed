from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('feeder', '0079_add_groupbadge_is_disabled'),
    ]

    operations = [
        migrations.AddField(
            model_name='arrival',
            name='team',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                to='feeder.direction',
            ),
        ),
        migrations.AddField(
            model_name='arrival',
            name='role',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                to='feeder.volunteerrole',
            ),
        ),
    ]
