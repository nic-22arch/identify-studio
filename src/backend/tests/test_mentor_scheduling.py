from datetime import datetime

from app.models.mentor import MentorSession, SessionStatus
from app.services.mentor_service import find_overlap


def _session(
    mentor_id="mentor-1",
    venue="Room A",
    scheduled_at=None,
    status=SessionStatus.SCHEDULED,
    duration_minutes=60,
):
    return MentorSession(
        id="s1",
        mentor_id=mentor_id,
        student_id="student-1",
        scheduled_at=scheduled_at or datetime(2026, 8, 1, 10, 0),
        venue=venue,
        duration_minutes=duration_minutes,
        status=status,
    )


def test_find_overlap_returns_none_when_no_sessions():
    assert find_overlap([], "mentor-1", "Room A", datetime(2026, 8, 1, 10, 0)) is None


def test_find_overlap_detects_same_mentor_overlap():
    existing = [_session(mentor_id="mentor-1", scheduled_at=datetime(2026, 8, 1, 10, 0))]
    conflict = find_overlap(existing, "mentor-1", "Room B", datetime(2026, 8, 1, 10, 30))
    assert conflict is not None


def test_find_overlap_detects_same_venue_overlap():
    existing = [_session(mentor_id="mentor-2", venue="Room A", scheduled_at=datetime(2026, 8, 1, 10, 0))]
    conflict = find_overlap(existing, "mentor-1", "Room A", datetime(2026, 8, 1, 10, 30))
    assert conflict is not None


def test_find_overlap_returns_none_for_different_mentor_and_venue():
    existing = [_session(mentor_id="mentor-2", venue="Room B", scheduled_at=datetime(2026, 8, 1, 10, 0))]
    conflict = find_overlap(existing, "mentor-1", "Room A", datetime(2026, 8, 1, 10, 30))
    assert conflict is None


def test_find_overlap_returns_none_for_non_overlapping_time():
    existing = [_session(mentor_id="mentor-1", scheduled_at=datetime(2026, 8, 1, 10, 0))]
    conflict = find_overlap(existing, "mentor-1", "Room A", datetime(2026, 8, 1, 12, 0))
    assert conflict is None


def test_find_overlap_ignores_cancelled_sessions():
    existing = [
        _session(
            mentor_id="mentor-1",
            scheduled_at=datetime(2026, 8, 1, 10, 0),
            status=SessionStatus.CANCELLED,
        )
    ]
    conflict = find_overlap(existing, "mentor-1", "Room A", datetime(2026, 8, 1, 10, 30))
    assert conflict is None


def test_find_overlap_uses_each_sessions_own_duration():
    """A 90-minute existing session should still block a booking 61 minutes later,
    even though that's past the old fixed 60-minute assumption."""
    existing = [
        _session(
            mentor_id="mentor-1",
            scheduled_at=datetime(2026, 8, 1, 10, 0),
            duration_minutes=90,
        )
    ]
    conflict = find_overlap(existing, "mentor-1", "Room A", datetime(2026, 8, 1, 11, 1))
    assert conflict is not None


def test_find_overlap_respects_a_short_existing_session():
    """A 30-minute existing session shouldn't block a booking starting 30 minutes later,
    even though that's inside the old fixed 60-minute assumption."""
    existing = [
        _session(
            mentor_id="mentor-1",
            scheduled_at=datetime(2026, 8, 1, 10, 0),
            duration_minutes=30,
        )
    ]
    conflict = find_overlap(existing, "mentor-1", "Room A", datetime(2026, 8, 1, 10, 30))
    assert conflict is None


def test_find_overlap_uses_the_candidate_sessions_own_duration():
    """A 90-minute candidate booking should conflict with a session starting 61 minutes in."""
    existing = [_session(mentor_id="mentor-1", scheduled_at=datetime(2026, 8, 1, 11, 1))]
    conflict = find_overlap(
        existing, "mentor-1", "Room A", datetime(2026, 8, 1, 10, 0), duration_minutes=90
    )
    assert conflict is not None
