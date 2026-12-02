from datetime import date
from types import SimpleNamespace
from uuid import uuid4

from django.test import TestCase

from feeder import models
from feeder.serializers import RetrieveVolunteerSerializer, VolunteerSerializer
from feeder.sync_serializers import ArrivalHistoryDataSerializer
from history.models import History


class ArrivalTeamRoleTests(TestCase):
    def setUp(self):
        direction_type = models.DirectionType.objects.create(id="TEST", name="Test")
        self.direction = models.Direction.objects.create(name="Test direction", type=direction_type)
        self.role = models.VolunteerRole.objects.create(id="TEST", name="Test role", color="FFFFFF")
        self.volunteer = models.Volunteer.objects.create(first_name="Test volunteer")
        self.arrival = models.Arrival.objects.create(
            volunteer=self.volunteer,
            arrival_date=date(2026, 7, 1),
            departure_date=date(2026, 7, 2),
        )
        self.status = models.Status.objects.create(
            id="TEST",
            name="Test status",
            visible="Test",
            description="Test status",
        )
        self.transport = models.Transport.objects.create(id="TEST", name="Test transport")

    def test_volunteer_card_includes_optional_arrival_fields(self):
        arrival_data = RetrieveVolunteerSerializer(self.volunteer).data["arrivals"][0]
        self.assertIsNone(arrival_data["team"])
        self.assertIsNone(arrival_data["role"])

        self.arrival.team = self.direction
        self.arrival.role = self.role
        self.arrival.save(update_fields=["team", "role"])

        arrival_data = RetrieveVolunteerSerializer(self.volunteer).data["arrivals"][0]
        self.assertEqual(arrival_data["team"], self.direction.pk)
        self.assertEqual(arrival_data["role"], self.role.pk)

    def test_nested_arrival_relation_ids_are_resolved(self):
        serializer = VolunteerSerializer()

        prepared = serializer._prepare_arrival_data({
            "team": str(self.direction.pk),
            "role": self.role.pk,
        })

        self.assertEqual(prepared["team"], self.direction)
        self.assertEqual(prepared["role"], self.role)
        self.assertNotIn("team", serializer._prepare_arrival_data({}))
        self.assertNotIn("role", serializer._prepare_arrival_data({}))

    def test_arrival_history_serializes_team_and_role_foreign_keys(self):
        serializer = VolunteerSerializer(context={
            "request": SimpleNamespace(user=SimpleNamespace(uuid="test-user")),
        })

        serializer._process_arrivals(self.volunteer, [{
            "id": str(self.arrival.id),
            "team": str(self.direction.pk),
            "role": self.role.pk,
        }])

        history = History.objects.get(
            object_name="arrival",
            status=History.STATUS_UPDATE,
            data__id=str(self.arrival.id),
        )
        self.assertEqual(history.data["team"], str(self.direction.pk))
        self.assertEqual(history.data["role"], self.role.pk)

    def test_sync_accepts_legacy_arrivals_without_team_and_role(self):
        serializer = ArrivalHistoryDataSerializer(data=self._sync_payload())

        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertNotIn("team", serializer.validated_data)
        self.assertNotIn("role", serializer.validated_data)

    def test_sync_legacy_update_preserves_existing_team_and_role(self):
        self.arrival.team = self.direction
        self.arrival.role = self.role
        self.arrival.status = self.status
        self.arrival.arrival_transport = self.transport
        self.arrival.departure_transport = self.transport
        self.arrival.save()

        serializer = ArrivalHistoryDataSerializer(
            instance=self.arrival,
            data=self._sync_payload(id=str(self.arrival.id)),
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        updated_arrival = serializer.save()

        self.assertEqual(updated_arrival.team, self.direction)
        self.assertEqual(updated_arrival.role, self.role)

    def test_sync_accepts_and_serializes_team_and_role_ids(self):
        serializer = ArrivalHistoryDataSerializer(
            data=self._sync_payload(team=str(self.direction.pk), role=self.role.pk)
        )

        self.assertTrue(serializer.is_valid(), serializer.errors)
        self.assertEqual(serializer.validated_data["team"], self.direction)
        self.assertEqual(serializer.validated_data["role"], self.role)

        synced_arrival = serializer.save()
        history = History.objects.get(
            object_name="arrival",
            status=History.STATUS_CREATE,
            data__id=str(synced_arrival.id),
        )
        self.assertEqual(history.data["team"], str(self.direction.pk))
        self.assertEqual(history.data["role"], self.role.pk)

        self.arrival.status = self.status
        self.arrival.arrival_transport = self.transport
        self.arrival.departure_transport = self.transport
        self.arrival.team = self.direction
        self.arrival.role = self.role
        self.arrival.save()

        serialized = ArrivalHistoryDataSerializer(self.arrival).data
        self.assertEqual(serialized["team"], self.direction.pk)
        self.assertEqual(serialized["role"], self.role.pk)

    def _sync_payload(self, **fields):
        return {
            "id": str(uuid4()),
            "badge": str(self.volunteer.uuid),
            "status": self.status.pk,
            "arrival_date": "2026-07-01",
            "arrival_transport": self.transport.pk,
            "departure_date": "2026-07-02",
            "departure_transport": self.transport.pk,
            **fields,
        }
