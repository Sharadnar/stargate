# Stargate UI

Angular front end for the Stargate API: find people, see an astronaut's career, add people and duties.

## Run it

Start the API first, from `exercise1/api`:

```
dotnet tool restore
dotnet ef database update
dotnet run --launch-profile http
```

Then, from this folder:

```
npm install
npm start
```

Open http://localhost:4200. The dev server forwards `/api` to the API on port 5204 (`proxy.conf.json`).

## Test it

```
npm test
```

## Layout

Business rules live in the API. The UI checks only that required fields are filled in, and shows the API's reason when it rejects a request.

- `src/app/core`: API service, models, and how a career status is labelled
- `src/app/people`: the people list and the add-person form
- `src/app/person`: one person's career, duty timeline, and add-duty form
