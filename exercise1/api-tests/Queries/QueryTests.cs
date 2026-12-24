using StargateAPI.Business.Data;
using StargateAPI.Business.Queries;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Queries;

public sealed class QueryTests : IDisposable
{
    private readonly TestDatabase _database = new();
    private readonly StargateContext _context;

    public QueryTests() => _context = _database.CreateContext();

    public void Dispose()
    {
        _context.Dispose();
        _database.Dispose();
    }

    [Fact]
    public async Task GetPeople_returns_an_empty_list_when_there_is_no_one()
    {
        var result = await new GetPeopleHandler(_context).Handle(new GetPeople(), CancellationToken.None);

        Assert.Empty(result.People);
        Assert.True(result.Success);
    }

    [Fact]
    public async Task GetPeople_returns_astronauts_and_everyone_else()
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

    [Fact]
    public async Task GetPersonByName_returns_the_astronaut_details()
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
    public async Task GetAstronautDutiesByName_returns_only_that_persons_duties_newest_first()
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
    public async Task GetAstronautDutiesByName_returns_no_duties_for_someone_who_never_had_one()
    {
        _database.AddPerson("Catherine Langford");

        var result = await new GetAstronautDutiesByNameHandler(_context)
            .Handle(new GetAstronautDutiesByName { Name = "Catherine Langford" }, CancellationToken.None);

        Assert.Equal("Catherine Langford", result.Person.Name);
        Assert.Empty(result.AstronautDuties);
    }
}
