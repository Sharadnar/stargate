using System.Net;
using System.Net.Http.Json;
using System.Text;
using StargateAPI.Business.Queries;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Controllers;

/// <summary>Sends real HTTP requests, so routing, JSON and dependency injection are covered too.</summary>
public sealed class AstronautDutyControllerTests : IDisposable
{
    private readonly StargateApiFactory _factory = new();
    private readonly HttpClient _client;

    public AstronautDutyControllerTests() => _client = _factory.CreateClient();

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    [Fact]
    public async Task CreateAstronautDuty_WhenDutyIsNew_UpdatesPersonDetails()
    {
        await _client.PostAsJsonAsync("/Person", "Samantha Carter");

        var created = await _client.PostAsJsonAsync("/AstronautDuty", new
        {
            name = "Samantha Carter",
            rank = "Major",
            dutyTitle = "Mission Specialist",
            dutyStartDate = "1999-08-06"
        });

        Assert.Equal(HttpStatusCode.OK, created.StatusCode);
        var result = await _client.GetFromJsonAsync<GetPersonByNameResult>("/Person/Samantha%20Carter");
        Assert.Equal("Major", result!.Person!.CurrentRank);
        Assert.Equal("Mission Specialist", result.Person.CurrentDutyTitle);
    }

    [Theory]
    [InlineData("{ not json", "invalid start of a property name")]
    [InlineData("""{ "name": "Samantha Carter", "dutyStartDate": "1999-08-06" }""", "missing required properties including: 'rank', 'dutyTitle'")]
    [InlineData("""{ "name": "Samantha Carter", "rank": "Major", "dutyTitle": "Pilot", "dutyStartDate": "soon" }""", "$.dutyStartDate")]
    public async Task CreateAstronautDuty_WhenBodyIsUnreadable_ReturnsBadRequest(string body, string reason)
    {
        var response = await _client.PostAsync("/AstronautDuty", new StringContent(body, Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(reason, await response.Content.ReadAsStringAsync());
    }
}
