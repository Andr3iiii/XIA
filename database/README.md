# StrandPath XAI — Database Initialization & Non-Production Seeds

- `init/`: Optional PostgreSQL bootstrap SQL mounted into `/docker-entrypoint-initdb.d`.
- `seeds/seed_dev.py`: Non-production development & QA seed script creating demo Admin, Counselor, sample Grade 10 students, and the 10 clearly flagged functional QA tester bots (`is_test_bot=True`).

Never run development seeds in a live institutional production database.
