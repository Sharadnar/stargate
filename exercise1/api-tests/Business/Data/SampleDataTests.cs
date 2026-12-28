using Microsoft.EntityFrameworkCore;
using StargateAPI.Business.Data;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Business.Data;

public sealed class SampleDataTests : IDisposable
{
    private readonly TestDatabase _database = new();

    public void Dispose() => _database.Dispose();

    [Fact]
    public void Loads_everyone_into_an_empty_database_only_once()
    {
        using var context = _database.CreateContext();

        SampleData.AddIfEmpty(context);
        SampleData.AddIfEmpty(context);

        Assert.Equal(SampleData.CreatePeople().Count, context.People.Count());
    }

    [Fact]
    public void Leaves_existing_data_alone()
    {
        _database.AddPerson("Samantha Carter");
        using var context = _database.CreateContext();

        SampleData.AddIfEmpty(context);

        var person = Assert.Single(context.People);
        Assert.Equal("Samantha Carter", person.Name);
    }

    [Fact]
    public void Covers_every_career_status()
    {
        using var context = _database.CreateContext();
        SampleData.AddIfEmpty(context);
        var people = context.People.Include(person => person.AstronautDetail).ToList();

        Assert.Contains(people, person => person.AstronautDetail is null);
        Assert.Contains(people, person => person.AstronautDetail is { CareerEndDate: null });
        Assert.Contains(people, person => person.AstronautDetail is { CareerEndDate: not null });
    }

    [Fact]
    public void Works_out_end_dates_and_details_for_a_whole_career()
    {
        var person = SampleData.CreatePeople().Single(person => person.Name == "George Hammond");

        Assert.Equal([new DateTime(2004, 7, 9), null], person.AstronautDuties.Select(duty => duty.DutyEndDate));
        Assert.Equal("RETIRED", person.AstronautDetail!.CurrentDutyTitle);
        Assert.Equal(new DateTime(1995, 3, 1), person.AstronautDetail.CareerStartDate);
        Assert.Equal(new DateTime(2004, 7, 9), person.AstronautDetail.CareerEndDate);
    }
}
