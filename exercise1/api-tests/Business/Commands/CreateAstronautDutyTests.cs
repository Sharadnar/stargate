using Microsoft.AspNetCore.Http;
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
    // Tests DUTY-1.3
    public async Task Process_WhenDutyIsRepeated_ThrowsBadHttpRequestException()
    {
        var startDate = new DateTime(1999, 8, 6);
        _database.AddAstronaut("Samantha Carter", "Major", "Mission Specialist", startDate);
        using var context = _database.CreateContext();
        var preProcessor = new CreateAstronautDutyPreProcessor(context);

        var sameDuty = await Record.ExceptionAsync(() =>
            preProcessor.Process(Request("Samantha Carter", startDate), CancellationToken.None));
        var nextDay = await Record.ExceptionAsync(() =>
            preProcessor.Process(Request("Samantha Carter", startDate.AddDays(1)), CancellationToken.None));

        // An unknown person gives the same error, so the next day shows that the repeat is what was rejected.
        Assert.IsType<BadHttpRequestException>(sameDuty);
        Assert.Null(nextDay);
    }
}
