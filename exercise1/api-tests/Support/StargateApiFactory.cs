using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using StargateAPI.Business.Data;

namespace StargateAPI.Tests.Support;

/// <summary>Runs the whole API in memory, against its own empty database.</summary>
public sealed class StargateApiFactory : WebApplicationFactory<Program>
{
    private readonly string _connectionString = $"Data Source={Guid.NewGuid()};Mode=Memory;Cache=Shared";
    private readonly SqliteConnection _keepAlive;

    public StargateApiFactory()
    {
        // A shared in-memory database lasts only while a connection to it is open.
        _keepAlive = new SqliteConnection(_connectionString);
        _keepAlive.Open();

        using var scope = Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<StargateContext>().Database.Migrate();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Any environment but Development, so that the sample data isn't loaded.
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:StarbaseApiDatabase", _connectionString);
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing) _keepAlive.Dispose();
    }
}
