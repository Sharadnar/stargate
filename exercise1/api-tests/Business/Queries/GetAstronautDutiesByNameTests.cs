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
    public async Task Handler_returns_only_that_persons_duties_newest_first()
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

        Assert.Equal("Samantha Carter", result.Person.Name);
        Assert.Equal(["Mission Specialist", "Science Officer"], result.AstronautDuties.Select(duty => duty.DutyTitle));
        Assert.Equal(new DateTime(1999, 8, 5), result.AstronautDuties[1].DutyEndDate);
    }

    [Fact]
    public async Task Handler_returns_no_duties_for_someone_who_never_had_one()
    {
        _database.AddPerson("Catherine Langford");

        var result = await new GetAstronautDutiesByNameHandler(_context)
            .Handle(new GetAstronautDutiesByName { Name = "Catherine Langford" }, CancellationToken.None);

        Assert.Equal("Catherine Langford", result.Person.Name);
        Assert.Empty(result.AstronautDuties);
    }
}
