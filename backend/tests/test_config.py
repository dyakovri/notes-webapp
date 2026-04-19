from app.config import settings


def test_settings_load():
    assert settings.secret_key == "test-secret-key-32-chars-minimum!!"
    assert settings.access_token_ttl == 900
    assert settings.refresh_token_ttl == 604800
    assert settings.api_token_default_ttl is None
