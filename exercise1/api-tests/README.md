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

## Writing tests

- Name tests `Method_WhenCondition_Result`, such as `Handle_WhenDutyIsNew_SavesDutyAndReturnsId`.
- Name the requirements a test checks in a comment above the method, such as `// Tests DUTY-2.1`, and add the test to the [traceability tables](../../docs/requirements.md#traceability).
- Put tests at the same path as the file they test: `api/Business/Queries/GetPeople.cs` is tested by `Business/Queries/GetPeopleTests.cs`.
- Test rules and saved data with the handler, and status codes, JSON and registration with the controller.
- Check one thing per line. Save the result of `Assert.Single` in a variable instead of nesting it in another assertion.
- When something should be rejected, check why: the exact exception or status, and the message. If two causes look the same, also show that the valid version of the request is accepted.
- Don't rely on "nothing was thrown". Check the result, such as the saved row.

## Sample data

`SampleData` fills an empty Development database. To start over with it, stop the API, then from `exercise1/api`:

```
dotnet restore
dotnet tool restore
dotnet ef database drop --force
dotnet ef database update
```
