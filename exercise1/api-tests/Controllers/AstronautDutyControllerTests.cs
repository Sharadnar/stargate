using System.Net;
using System.Net.Http.Json;
using System.Text;
using StargateAPI.Business.Commands;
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
    // Tests DATA-2.3
    public async Task CreateAstronautDuty_WhenDutyIsNew_UpdatesPersonDetails()
    {
        await _client.PostAsJsonAsync("/Person", "Samantha Carter");

        var response = await PostAstronautDuty("Samantha Carter", "Major", "Mission Specialist", new DateTime(1999, 08, 06));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await _client.GetFromJsonAsync<GetPersonByNameResult>("/Person/Samantha%20Carter");
        Assert.Equal("Major", result!.Person!.CurrentRank);
        Assert.Equal("Mission Specialist", result.Person.CurrentDutyTitle);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(0)]
    // Tests DUTY-4.2
    public async Task CreateAstronautDuty_WhenStartIsNotAfterCurrentDuty_ReturnsConflict(int daysToAdd)
    {
        // Arrange
        await _client.PostAsJsonAsync("/Person", "Samantha Carter");
        var previousStartDate = new DateTime(1999, 08, 06);
        await AddAstronautDuty("Samantha Carter", "Major", "Mission Specialist", previousStartDate);

        // Act
        var response = await PostAstronautDuty("Samantha Carter", "Major", "Squad Leader", previousStartDate.AddDays(daysToAdd));

        // Assert
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<CreateAstronautDutyResult>();
        Assert.Equal("Start date must be after current duty", result!.Message);

        var saved = await _client.GetFromJsonAsync<GetAstronautDutiesByNameResult>("/AstronautDuty/Samantha%20Carter");
        var duty = Assert.Single(saved!.AstronautDuties);
        Assert.Equal("Mission Specialist", duty.DutyTitle);
        Assert.Null(duty.DutyEndDate);
        Assert.Equal("Mission Specialist", saved.Person!.CurrentDutyTitle);
    }

    [Fact]
    // Tests DUTY-4.2
    public async Task CreateAstronautDuty_WhenStartIsDayAfterCurrentDuty_ReturnsOk()
    {
        // Arrange
        await _client.PostAsJsonAsync("/Person", "Samantha Carter");
        var previousStartDate = new DateTime(1999, 08, 06);
        await AddAstronautDuty("Samantha Carter", "Major", "Mission Specialist", previousStartDate);

        // Act
        var response = await PostAstronautDuty("Samantha Carter", "Major", "Squad Leader", previousStartDate.AddDays(1));

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var saved = await _client.GetFromJsonAsync<GetAstronautDutiesByNameResult>("/AstronautDuty/Samantha%20Carter");
        Assert.Equal(["Squad Leader", "Mission Specialist"], saved!.AstronautDuties.Select(duty => duty.DutyTitle));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(14)]
    // Tests DUTY-1.3
    public async Task CreateAstronautDuty_WhenDutyIsRepeated_ReturnsConflict(int hoursToAdd)
    {
        // Arrange
        await _client.PostAsJsonAsync("/Person", "Samantha Carter");
        var startDate = new DateTime(1999, 08, 06);
        await AddAstronautDuty("Samantha Carter", "Major", "Mission Specialist", startDate);

        // Act
        var response = await PostAstronautDuty("Samantha Carter", "Major", "Mission Specialist", startDate.AddHours(hoursToAdd));

        // Assert
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<CreateAstronautDutyResult>();
        Assert.Equal("Start date must be after current duty", result!.Message);

        var saved = await _client.GetFromJsonAsync<GetAstronautDutiesByNameResult>("/AstronautDuty/Samantha%20Carter");
        var duty = Assert.Single(saved!.AstronautDuties);
        Assert.Null(duty.DutyEndDate);
    }

    [Fact]
    // Tests DUTY-1.4
    public async Task CreateAstronautDuty_WhenAnotherPersonHasSameDuty_ReturnsOk()
    {
        // Arrange
        await _client.PostAsJsonAsync("/Person", "Samantha Carter");
        await _client.PostAsJsonAsync("/Person", "Jonas Quinn");
        var startDate = new DateTime(1999, 08, 06);
        await AddAstronautDuty("Samantha Carter", "Major", "Mission Specialist", startDate);

        // Act
        var response = await PostAstronautDuty("Jonas Quinn", "Major", "Mission Specialist", startDate);

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        foreach (var name in new[] { "Samantha Carter", "Jonas Quinn" })
        {
            var saved = await _client.GetFromJsonAsync<GetAstronautDutiesByNameResult>($"/AstronautDuty/{name}");
            var duty = Assert.Single(saved!.AstronautDuties);
            Assert.Equal("Mission Specialist", duty.DutyTitle);
            Assert.Equal(startDate, duty.DutyStartDate);
        }
    }

    [Fact]
    // Tests SAFE-1.3
    public async Task CreateAstronautDuty_WhenNameHasApostrophe_SavesDuty()
    {
        // Arrange
        await _client.PostAsJsonAsync("/Person", "Teal'c");

        // Act
        var response = await PostAstronautDuty("Teal'c", "Jaffa Master", "Mission Specialist", new DateTime(1997, 08, 01));

        // Assert
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var found = await _client.GetFromJsonAsync<GetPersonByNameResult>("/Person/Teal'c");
        Assert.Equal("Teal'c", found!.Person!.Name);
        var saved = await _client.GetFromJsonAsync<GetAstronautDutiesByNameResult>("/AstronautDuty/Teal'c");
        var duty = Assert.Single(saved!.AstronautDuties);
        Assert.Equal("Mission Specialist", duty.DutyTitle);
    }

    [Fact]
    // Tests DUTY-2.1
    public async Task GetAstronautDutiesByName_WhenPersonHasDuties_ReturnsDuties()
    {
        // Arrange
        await _client.PostAsJsonAsync("/Person", "Samantha Carter");

        await AddAstronautDuty("Samantha Carter", "Major", "Mission Specialist", new DateTime(1999, 08, 06));
        await AddAstronautDuty("Samantha Carter", "Lieutenant Colonel", "Mission Specialist", new DateTime(2002, 01, 16));
        await AddAstronautDuty("Samantha Carter", "Colonel", "Brigade Commander", new DateTime(2005, 04, 10));

        // Act
        var result = await _client.GetFromJsonAsync<GetAstronautDutiesByNameResult>("/AstronautDuty/Samantha%20Carter");
        // Assert
        Assert.Equal(["Colonel", "Lieutenant Colonel", "Major"], result!.AstronautDuties.Select(duty => duty.Rank));
    }

    [Fact]
    // Tests PER-4.2, SAFE-2.1
    public async Task GetAstronautDutiesByName_WhenPersonIsUnknown_ReturnsNotFound()
    {
        // Arrange
        // Database is empty

        // Act
        var response = await _client.GetAsync("/AstronautDuty/Samantha%20Carter");

        // Assert
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<GetAstronautDutiesByNameResult>();
        Assert.Equal("Unknown person", result!.Message);
    }

    [Theory]
    [InlineData("{ not json", "invalid start of a property name")]
    [InlineData("""{ "name": "Samantha Carter", "dutyStartDate": "1999-08-06" }""", "missing required properties including: 'rank', 'dutyTitle'")]
    [InlineData("""{ "name": "Samantha Carter", "rank": "Major", "dutyTitle": "Pilot", "dutyStartDate": "soon" }""", "$.dutyStartDate")]
    // Tests SAFE-1.1
    public async Task CreateAstronautDuty_WhenBodyIsUnreadable_ReturnsBadRequest(string body, string reason)
    {
        var response = await _client.PostAsync("/AstronautDuty", new StringContent(body, Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(reason, await response.Content.ReadAsStringAsync());
    }

    private async Task AddAstronautDuty(string inputName, string inputRank, string inputDutyTitle, DateTime inputDutyStartDate)
    {
        var response = await PostAstronautDuty(inputName, inputRank, inputDutyTitle, inputDutyStartDate);
        response.EnsureSuccessStatusCode();
    }

    private async Task<HttpResponseMessage> PostAstronautDuty(string inputName, string inputRank, string inputDutyTitle, DateTime inputDutyStartDate)
    {
        return await _client.PostAsJsonAsync("/AstronautDuty", new
        {
            name = inputName,
            rank = inputRank,
            dutyTitle = inputDutyTitle,
            dutyStartDate = inputDutyStartDate
        });
    }
}
