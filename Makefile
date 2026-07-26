# DCIT208 Universal Makefile Contract
# Each team must map these commands to its chosen technology stack.
# Replace the placeholder commands before the required checkpoint.

setup:
	pip install -r src/backend/requirements.txt
	pip install ruff

lint:
	ruff check src/backend/

test:
	python -m pytest src/backend/tests/

run:
	uvicorn app.main:app --reload --app-dir src/backend
