import os

import pytest


@pytest.fixture(scope="session")
def browser_context_args(browser_context_args):
    if os.getenv("FEED_IGNORE_HTTPS_ERRORS") == "1":
        return {**browser_context_args, "ignore_https_errors": True}
    return browser_context_args

# Добавляем аргумент командной строки
def pytest_addoption(parser):
    parser.addoption(
        "--language", action="store", default="en"
    )

# Фикстура для получения значения аргумента
@pytest.fixture
def language(request):
    return request.config.getoption("--language")
