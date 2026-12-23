# Billing and Collection Management System

This repository is a software engineering case study and a working web application for recurring customer billing and payment collection.

The system helps business operators and managers:

- maintain customers and service contracts
- generate and review periodic charges
- confirm charges before collection
- submit confirmed charges to a simulated payment processor
- track successful, failed, and outstanding collections
- preserve historical billing records

No real money is transferred. The payment processor is simulated.

## Documentation

Start with the [documentation index](docs/README.md). It explains the purpose of each document and a suggested reading order.

The engineering record includes requirements, domain analysis, diagrams, architecture decisions, test planning, and traceability from requirements to verification.

## Run the application

```bash
nix develop
npm ci
npm run db:setup
npm run dev
```

Then open `http://localhost:3000`. Local demonstration accounts are `operator` / `operator-pass` and `manager` / `manager-pass`.

Full environment setup, database initialization, tests, and startup commands are documented in [docs/development/environment.md](docs/development/environment.md).

A new developer should be able to build, run, and test the project using only that document and the repository contents.
