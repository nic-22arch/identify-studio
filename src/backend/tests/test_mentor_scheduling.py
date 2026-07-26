from datetime import datetime

from app.models.mentor import MentorSession, SessionStatus
from app.services.mentor_service import find_overlap


def _session(mentor_id="mentor-1", venue="Room A", scheduled_at=None, status=SessionStatus.SCHEDULED):
    return MentorSession(
        id="s1",
        mentor_id=mentor_id,
        student_id="student-1",
        scheduled_at=scheduled_at or datetime(2026, 8, 1, 10, 0),
        venue=venue,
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
