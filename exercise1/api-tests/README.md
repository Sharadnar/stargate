# API tests

From `exercise1`:

```
dotnet test
```

With coverage (generated code excluded):

```
dotnet test --settings api-tests/coverage.runsettings --collect "XPlat Code Coverage"
```

- `Support/TestDatabase`: an in-memory SQLite database built from the real migrations, for testing one handler at a time.
- `Support/StargateApiFactory`: the whole API in memory, for testing over HTTP.

## Sample data

`SampleData` fills an empty Development database. To start over with it, stop the API, then from `exercise1/api`:

```
dotnet tool restore
dotnet ef database drop --force
dotnet ef database update
```
