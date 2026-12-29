using StargateAPI.Business.Data;
using StargateAPI.Business.Queries;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Business.Queries;

public sealed class GetAstronautDutiesByNameTests : IDisposable
{
    private readonly TestDatabase _database = new();
    private readonly StargateContext _context;

    public GetAstronautDutiesByNameTests() => _context = _database.CreateContext();

    public void Dispose()
    {
        _context.Dispose();
        _database.Dispose();
    }

    [Fact]
    // Tests DUTY-2.1
    public async Task Handle_WhenPersonHasDuties_ReturnsOnlyTheirsNewestFirst()
    {
        _database.AddAstronaut("Jonas Quinn", "Specialist", "Linguist", new DateTime(2002, 6, 7));
        using (var setup = _database.CreateContext())
        {
            setup.People.Add(new Person
            {
                Name = "Samantha Carter",
                AstronautDuties =
                {
                    new AstronautDuty { Rank = "Captain", DutyTitle = "Science Officer", DutyStartDate = new DateTime(1997, 7, 27), DutyEndDate = new DateTime(1999, 8, 5) },
                    new AstronautDuty { Rank = "Major", DutyTitle = "Mission Specialist", DutyStartDate = new DateTime(1999, 8, 6) }
                }
            });
            setup.SaveChanges();
        }

        var result = await new GetAstronautDutiesByNameHandler(_context)
            .Handle(new GetAstronautDutiesByName { Name = "Samantha Carter" }, CancellationToken.None);

        Assert.Equal("Samantha Carter", result.Person!.Name);
        Assert.Equal(["Mission Specialist", "Science Officer"], result.AstronautDuties.Select(duty => duty.DutyTitle));
        Assert.Equal(new DateTime(1999, 8, 5), result.AstronautDuties[1].DutyEndDate);
    }

    [Fact]
    // Tests DATA-4.1
    public async Task Handle_WhenPersonHasNoDuties_ReturnsEmptyList()
    {
        _database.AddPerson("Catherine Langford");

        var result = await new GetAstronautDutiesByNameHandler(_context)
            .Handle(new GetAstronautDutiesByName { Name = "Catherine Langford" }, CancellationToken.None);

        Assert.Equal("Catherine Langford", result.Person!.Name);
        Assert.Empty(result.AstronautDuties);
    }

    [Fact]
    // Tests SAFE-1.2
    public async Task Handle_WhenNameIsSql_ReturnsNoPersonOrDuties()
    {
        _database.AddAstronaut("Samantha Carter", "Major", "Mission Specialist", new DateTime(1999, 8, 6));

        var result = await new GetAstronautDutiesByNameHandler(_context)
            .Handle(new GetAstronautDutiesByName { Name = "' OR 1=1 --" }, CancellationToken.None);

        Assert.Equal("Unknown person", result.Message);
        Assert.Null(result.Person);
        Assert.Empty(result.AstronautDuties);
    }
}
