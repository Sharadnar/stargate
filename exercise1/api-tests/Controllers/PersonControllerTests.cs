using System.Net;
using System.Net.Http.Json;
using System.Text;
using StargateAPI.Business.Commands;
using StargateAPI.Business.Queries;
using StargateAPI.Tests.Support;

namespace StargateAPI.Tests.Controllers;

/// <summary>Sends real HTTP requests, so routing, JSON and dependency injection are covered too.</summary>
public sealed class PersonControllerTests : IDisposable
{
    private readonly StargateApiFactory _factory = new();
    private readonly HttpClient _client;

    public PersonControllerTests() => _client = _factory.CreateClient();

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    [Fact]
    // Tests PER-2.1
    public async Task CreatePerson_WhenNameIsNew_PersonCanBeRetrieved()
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

    [Theory]
    [InlineData("", "non-empty request body")]
    [InlineData("{ not json", "invalid start of a property name")]
    // Tests SAFE-1.1
    public async Task CreatePerson_WhenBodyIsUnreadable_ReturnsBadRequest(string body, string reason)
    {
        var response = await _client.PostAsync("/Person", new StringContent(body, Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(reason, await response.Content.ReadAsStringAsync());
    }
}
