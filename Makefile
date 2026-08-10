# DCIT208 Universal Makefile Contract
# Each team must map these commands to its chosen technology stack.
# Replace the placeholder commands before the required checkpoint.

setup:
	pip install -r src/backend/requirements.txt
	pip install ruff
	cd src/mobile && npm install

lint:
	ruff check src/backend/
	cd src/mobile && npx expo lint

test:
	python -m pytest src/backend/tests/
	cd src/mobile && npx jest --passWithNoTests

run:
	uvicorn app.main:app --reload --app-dir src/backend

mobile-run:
	cd src/mobile && npx expo start

build-web:
	cd src/mobile && npx expo export --platform web

deploy:
	vercel --prod
