import pytest

from app.services import respcache


@pytest.fixture(autouse=True)
def _fresh_response_cache():
    respcache.clear()
    yield
    respcache.clear()
