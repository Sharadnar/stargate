using StargateAPI.Business.Commands;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Business.Commands;

public sealed class CreatePersonTests : IDisposable
{
    private readonly TestDatabase _database = new();

    public void Dispose() => _database.Dispose();

    [Fact]
    public async Task Handler_saves_the_person_and_returns_their_id()
    {
        using var context = _database.CreateContext();

        var result = await new CreatePersonHandler(context)
            .Handle(new CreatePerson { Name = "Samantha Carter" }, CancellationToken.None);

        using var saved = _database.CreateContext();
        var person = Assert.Single(saved.People);
        Assert.Equal("Samantha Carter", person.Name);
        Assert.Equal(person.Id, result.Id);
        Assert.True(result.Success);
    }
}
