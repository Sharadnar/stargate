using Microsoft.EntityFrameworkCore;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Business.Data;

public sealed class StargateContextTests
{
    [Fact]
    public void Model_WhenComparedWithMigrations_HasNoPendingChanges()
    {
        using var database = new TestDatabase();
        using var context = database.CreateContext();

        Assert.False(context.Database.HasPendingModelChanges(), "An entity changed without a new migration.");
    }
}
