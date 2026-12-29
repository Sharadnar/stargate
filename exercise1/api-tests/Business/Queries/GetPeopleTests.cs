using StargateAPI.Business.Data;
using StargateAPI.Business.Queries;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Business.Queries;

public sealed class GetPeopleTests : IDisposable
{
    private readonly TestDatabase _database = new();
    private readonly StargateContext _context;

    public GetPeopleTests() => _context = _database.CreateContext();

    public void Dispose()
    {
        _context.Dispose();
        _database.Dispose();
    }

    [Fact]
    public async Task Handle_WhenThereAreNoPeople_ReturnsEmptyList()
    {
        var result = await new GetPeopleHandler(_context).Handle(new GetPeople(), CancellationToken.None);

        Assert.Empty(result.People);
        Assert.True(result.Success);
    }

    [Fact]
    // Tests DATA-4.1, PER-5.1
    public async Task Handle_WhenOnlySomeAreAstronauts_ReturnsEveryone()
    {
        _database.AddPerson("Catherine Langford");
        _database.AddAstronaut("Jonas Quinn", "Specialist", "Linguist", new DateTime(2002, 6, 7));

        var result = await new GetPeopleHandler(_context).Handle(new GetPeople(), CancellationToken.None);

        Assert.Equal(2, result.People.Count);
        var other = Assert.Single(result.People, person => person.Name == "Catherine Langford");
        Assert.Null(other.CareerStartDate);
        var astronaut = Assert.Single(result.People, person => person.Name == "Jonas Quinn");
        Assert.Equal("Linguist", astronaut.CurrentDutyTitle);
    }
}
