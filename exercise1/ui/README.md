# Stargate UI

Angular front end for the Stargate API: find people, see an astronaut's career, add people and duties.

## Run it

Create the database once, from `exercise1/api`:

```
dotnet restore
dotnet tool restore
dotnet ef database update
```

Then start the API and the UI together, from the repository's root (needs PowerShell 7):

```
./start.ps1
```

Open http://localhost:4200. The dev server forwards `/api` to the API on port 5204 (`proxy.conf.json`).

## Test it

```
npm test
```

## Layout

Business rules live in the API. The UI checks only that required fields are filled in, and shows the API's reason when it rejects a request.

- `src/app/core`: API service, models, and how a career status is labelled
- `src/app/gate`: the gate in the header, which shows whether the app is waiting for the API and how it went ([how its water works](src/app/gate/water.md))
- `src/app/people`: the people list and the add-person pop-up
- `src/app/person`: one person's career, duty timeline, and add-duty form
