using System.Net;
using System.Net.Http.Json;
using System.Text;
using StargateAPI.Business.Commands;
using StargateAPI.Business.Queries;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Controllers;

/// <summary>Sends real HTTP requests, so routing, JSON and dependency injection are covered too.</summary>
public sealed class EndpointTests : IDisposable
{
    private readonly StargateApiFactory _factory = new();
    private readonly HttpClient _client;

    public EndpointTests() => _client = _factory.CreateClient();

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    [Fact]
    public async Task A_new_person_can_be_added_and_then_retrieved()
    {
        var created = await _client.PostAsJsonAsync("/Person", "Samantha Carter");
        Assert.Equal(HttpStatusCode.OK, created.StatusCode);
        var createdBody = await created.Content.ReadFromJsonAsync<CreatePersonResult>();

        var one = await _client.GetFromJsonAsync<GetPersonByNameResult>("/Person/Samantha%20Carter");
        Assert.Equal(createdBody!.Id, one!.Person!.PersonId);

        var all = await _client.GetFromJsonAsync<GetPeopleResult>("/Person");
        var person = Assert.Single(all!.People);
        Assert.Equal("Samantha Carter", person.Name);
    }

    [Fact]
    public async Task A_new_duty_shows_up_on_the_person()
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
    [InlineData("/Person", "", "non-empty request body")]
    [InlineData("/Person", "{ not json", "invalid start of a property name")]
    [InlineData("/AstronautDuty", "{ not json", "invalid start of a property name")]
    [InlineData("/AstronautDuty", """{ "name": "Samantha Carter", "dutyStartDate": "1999-08-06" }""", "missing required properties including: 'rank', 'dutyTitle'")]
    [InlineData("/AstronautDuty", """{ "name": "Samantha Carter", "rank": "Major", "dutyTitle": "Pilot", "dutyStartDate": "soon" }""", "$.dutyStartDate")]
    public async Task A_body_that_cannot_be_read_is_a_bad_request(string url, string body, string reason)
    {
        var response = await _client.PostAsync(url, new StringContent(body, Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(reason, await response.Content.ReadAsStringAsync());
    }
}
