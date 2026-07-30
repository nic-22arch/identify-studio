from app.models.dashboard import EnrollmentModule, ModuleStatus, ModuleType
from app.services.dashboard_service import calculate_progress


def _module(status: ModuleStatus) -> EnrollmentModule:
    return EnrollmentModule(
        id="m1", module_name="Test Module", module_type=ModuleType.MANDATORY, status=status
    )


def test_calculate_progress_with_no_modules_is_zero():
    assert calculate_progress([]) == 0.0


def test_calculate_progress_with_none_completed():
    modules = [_module(ModuleStatus.NOT_STARTED), _module(ModuleStatus.IN_PROGRESS)]
    assert calculate_progress(modules) == 0.0


def test_calculate_progress_with_some_completed():
    modules = [
        _module(ModuleStatus.COMPLETED),
        _module(ModuleStatus.IN_PROGRESS),
        _module(ModuleStatus.NOT_STARTED),
        _module(ModuleStatus.COMPLETED),
    ]
    assert calculate_progress(modules) == 50.0


def test_calculate_progress_with_all_completed():
    modules = [_module(ModuleStatus.COMPLETED), _module(ModuleStatus.COMPLETED)]
    assert calculate_progress(modules) == 100.0
