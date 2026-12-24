using Microsoft.EntityFrameworkCore;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Data;

public sealed class MigrationTests
{
    [Fact]
    public void Migrations_match_the_entities()
    {
        using var database = new TestDatabase();
        using var context = database.CreateContext();

        Assert.False(context.Database.HasPendingModelChanges(), "An entity changed without a new migration.");
    }
}
