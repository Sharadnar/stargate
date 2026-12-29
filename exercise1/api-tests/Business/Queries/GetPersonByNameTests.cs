using StargateAPI.Business.Data;
using StargateAPI.Business.Queries;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Business.Queries;

public sealed class GetPersonByNameTests : IDisposable
{
    private readonly TestDatabase _database = new();
    private readonly StargateContext _context;

    public GetPersonByNameTests() => _context = _database.CreateContext();

    public void Dispose()
    {
        _context.Dispose();
        _database.Dispose();
    }

    [Fact]
    // Tests PER-4.1
    public async Task Handle_WhenPersonIsAstronaut_ReturnsAstronautDetails()
    {
        var saved = _database.AddAstronaut("Jonas Quinn", "Specialist", "Linguist", new DateTime(2002, 6, 7));
        _database.AddPerson("Catherine Langford");

        var result = await new GetPersonByNameHandler(_context)
            .Handle(new GetPersonByName { Name = "Jonas Quinn" }, CancellationToken.None);

        var person = result.Person;
        Assert.NotNull(person);
        Assert.Equal(saved.Id, person.PersonId);
        Assert.Equal("Jonas Quinn", person.Name);
        Assert.Equal("Specialist", person.CurrentRank);
        Assert.Equal("Linguist", person.CurrentDutyTitle);
        Assert.Equal(new DateTime(2002, 6, 7), person.CareerStartDate);
        Assert.Null(person.CareerEndDate);
    }

    [Fact]
    // Tests SAFE-1.2
    public async Task Handle_WhenNameIsSql_ReturnsNoPerson()
    {
        _database.AddPerson("Samantha Carter");

        var result = await new GetPersonByNameHandler(_context)
            .Handle(new GetPersonByName { Name = "' OR 1=1 --" }, CancellationToken.None);

        Assert.Null(result.Person);
    }
}
