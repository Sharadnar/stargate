using StargateAPI.Business.Commands;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Business.Commands;

public sealed class CreateAstronautDutyTests : IDisposable
{
    private readonly TestDatabase _database = new();

    public void Dispose() => _database.Dispose();

    private static CreateAstronautDuty Request(string name, DateTime startDate) =>
        new() { Name = name, Rank = "Major", DutyTitle = "Mission Specialist", DutyStartDate = startDate };

    [Fact]
    // Tests DATA-3.1, DUTY-1.1
    public async Task Handle_WhenDutyIsNew_SavesDutyAndReturnsId()
    {
        var person = _database.AddPerson("Samantha Carter");
        using var context = _database.CreateContext();

        var result = await new CreateAstronautDutyHandler(context)
            .Handle(Request("Samantha Carter", new DateTime(1999, 8, 6)), CancellationToken.None);

        using var saved = _database.CreateContext();
        var duty = Assert.Single(saved.AstronautDuties);
        Assert.Equal(result.Id, duty.Id);
        Assert.Equal(person.Id, duty.PersonId);
        Assert.Equal("Major", duty.Rank);
        Assert.Equal("Mission Specialist", duty.DutyTitle);
        Assert.Equal(new DateTime(1999, 8, 6), duty.DutyStartDate);
    }

    [Fact]
    // Tests DATA-2.2, DUTY-1.2
    public async Task Handle_WhenStartDateHasTime_SavesDateOnly()
    {
        _database.AddPerson("Samantha Carter");
        using var context = _database.CreateContext();

        await new CreateAstronautDutyHandler(context)
            .Handle(Request("Samantha Carter", new DateTime(1999, 8, 6, 14, 30, 0)), CancellationToken.None);

        using var saved = _database.CreateContext();
        var duty = Assert.Single(saved.AstronautDuties);
        Assert.Equal(new DateTime(1999, 8, 6), duty.DutyStartDate);
        var detail = Assert.Single(saved.AstronautDetails);
        Assert.Equal(new DateTime(1999, 8, 6), detail.CareerStartDate);
    }

    [Fact]
    public async Task Handle_WhenOtherAstronautsExist_LeavesThemUnchanged()
    {
        _database.AddPerson("Samantha Carter");
        var other = _database.AddAstronaut("Jonas Quinn", "Specialist", "Linguist", new DateTime(1998, 1, 1));
        using var context = _database.CreateContext();

        await new CreateAstronautDutyHandler(context)
            .Handle(Request("Samantha Carter", new DateTime(1999, 8, 6)), CancellationToken.None);

        using var saved = _database.CreateContext();
        var duty = Assert.Single(saved.AstronautDuties, duty => duty.PersonId == other.Id);
        Assert.Null(duty.DutyEndDate);
        var detail = Assert.Single(saved.AstronautDetails, detail => detail.PersonId == other.Id);
        Assert.Equal("Specialist", detail.CurrentRank);
        Assert.Equal("Linguist", detail.CurrentDutyTitle);
    }

    [Fact]
    // Tests SAFE-1.2
    public async Task Handle_WhenNameIsSql_SavesDutyToThatPerson()
    {
        _database.AddPerson("Samantha Carter");
        var person = _database.AddPerson("' OR 1=1 --");
        using var context = _database.CreateContext();

        await new CreateAstronautDutyHandler(context)
            .Handle(Request("' OR 1=1 --", new DateTime(1999, 8, 6)), CancellationToken.None);

        using var saved = _database.CreateContext();
        var duty = Assert.Single(saved.AstronautDuties);
        Assert.Equal(person.Id, duty.PersonId);
    }
}
