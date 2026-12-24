using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using StargateAPI.Business.Data;

namespace StargateAPI.Tests.Support;

/// <summary>
/// An empty in-memory SQLite database built from the real migrations. It lasts until disposed.
/// Use one context to act and another to check, so the check reads what was actually saved.
/// </summary>
public sealed class TestDatabase : IDisposable
{
    private readonly SqliteConnection _connection = new("Data Source=:memory:");

    public TestDatabase()
    {
        _connection.Open();
        using var context = CreateContext();
        context.Database.Migrate();
    }

    public StargateContext CreateContext() =>
        new(new DbContextOptionsBuilder<StargateContext>().UseSqlite(_connection).Options);

    public Person AddPerson(string name)
    {
        var person = new Person { Name = name };
        using var context = CreateContext();
        context.People.Add(person);
        context.SaveChanges();
        return person;
    }

    /// <summary>Adds a person on a first duty, with the matching astronaut detail.</summary>
    public Person AddAstronaut(string name, string rank, string dutyTitle, DateTime startDate)
    {
        var person = new Person
        {
            Name = name,
            AstronautDetail = new AstronautDetail
            {
                CurrentRank = rank,
                CurrentDutyTitle = dutyTitle,
                CareerStartDate = startDate
            },
            AstronautDuties = { new AstronautDuty { Rank = rank, DutyTitle = dutyTitle, DutyStartDate = startDate } }
        };
        using var context = CreateContext();
        context.People.Add(person);
        context.SaveChanges();
        return person;
    }

    public void Dispose() => _connection.Dispose();
}
