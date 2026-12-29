namespace StargateAPI.Business.Data
{
    /// <summary>
    /// People covering every combination of filled and empty fields that the rules allow.
    /// Loaded by `dotnet ef database update` in Development, and only into an empty database.
    /// </summary>
    public static class SampleData
    {
        public static void AddIfEmpty(StargateContext context)
        {
            if (context.People.Any()) return;

            context.People.AddRange(CreatePeople());
            context.SaveChanges();
        }

        public static List<Person> CreatePeople() =>
        [
            // Not astronauts: no astronaut records at all
            CreatePerson("Catherine Langford"),
            CreatePerson("Cher"),

            // Active, on a first duty: no previous duty, no end dates
            CreatePerson("Jonas Quinn", ("Specialist", "Mission Specialist", "2002-06-07")),

            // Active, with a previous duty: each way that rank and title can change
            CreatePerson("Samantha Carter", ("Captain", "Science Officer", "1997-07-27"), ("Major", "Mission Specialist", "1999-08-06")),
            CreatePerson("Cameron Mitchell", ("Major", "Pilot", "2003-02-10"), ("Lieutenant Colonel", "Pilot", "2005-07-15")),
            CreatePerson("Daniel Jackson", ("Civilian", "Linguist", "1997-07-27"), ("Civilian", "Archaeologist", "2003-06-13")),
            CreatePerson("Vala Mal Doran", ("Civilian", "Consultant", "2005-07-22"), ("Civilian", "Consultant", "2006-07-14")),

            // Retired: after one duty, after several, and with a promotion on retirement
            CreatePerson("George Hammond", ("Major General", "Commander", "1995-03-01"), ("Major General", "RETIRED", "2004-07-10")),
            CreatePerson("Walter Harriman", ("Airman", "Technician", "1997-07-27"), ("Sergeant", "Gate Operator", "2001-05-04"), ("Chief Master Sergeant", "Gate Operator", "2006-01-01"), ("Chief Master Sergeant", "RETIRED", "2011-01-01")),
            CreatePerson("Janet Fraiser", ("Captain", "Medical Officer", "1997-09-12"), ("Major", "RETIRED", "2004-02-11")),

            // Retired, then returned: active again, so no career end date
            CreatePerson("Jacob Carter", ("Major General", "Commander", "1990-01-15"), ("Major General", "RETIRED", "1996-05-01"), ("Major General", "Liaison", "1998-10-23")),

            // Dates: a one-day duty across a leap day, two people starting the same title on the same day
            CreatePerson("Evan Lorne", ("Captain", "Pilot", "2004-02-28"), ("Captain", "Geologist", "2004-02-29"), ("Major", "Team Leader", "2004-03-01")),
            CreatePerson("Laura Cadman", ("Lieutenant", "Explosives Expert", "2005-08-19")),
            CreatePerson("Aiden Ford", ("Lieutenant", "Explosives Expert", "2005-08-19")),
            CreatePerson("Rodney McKay", ("Civilian", "Science Officer", "2004-07-16"), ("Civilian", "Chief Scientist", "2006-07-14")),

            // Names: apostrophe, accents and hyphen, another alphabet, very long
            CreatePerson("Jack O'Neill", ("Colonel", "Commander", "1997-07-27")),
            CreatePerson("Zoë Núñez-Šimková", ("Doctor", "Flight Surgeon", "2010-05-01")),
            CreatePerson("山田 太郎", ("Civilian", "Engineer", "2012-09-30")),
            CreatePerson("Wolfgang Amadeus Maximilian Bartholomew Featherstonehaugh-Cholmondeley of Saint-Barthélemy the Younger", ("Observer", "International Oversight Representative", "2008-01-15")),

            // Easter eggs
            CreatePerson("Teal'c", ("First Prime", "Palace Guard", "1995-10-27"), ("Jaffa Master", "Mission Specialist", "1997-08-01")),
            CreatePerson("Thor", ("Supreme Commander", "Fleet Commander", "1998-01-30")),
            CreatePerson("Major Tom", ("Major", "Capsule Pilot", "1969-07-11")),
            CreatePerson("Henry Cavill", ("Captain", "Space Marine", "2022-12-16")),
            CreatePerson("Spock", ("Lieutenant Commander", "Science Officer", "1966-09-08"), ("Captain", "Ambassador", "1991-11-04")),
            CreatePerson("Buzz Lightyear", ("Captain", "Space Ranger", "1995-11-22")),
            CreatePerson("HAL 9000", ("Computer", "Ship Systems", "1992-01-12"), ("Computer", "RETIRED", "2001-06-01")),
        ];

        /// <summary>Takes a career's duties, oldest first, and works out the end dates and astronaut detail.</summary>
        private static Person CreatePerson(string name, params (string Rank, string Title, string Start)[] career)
        {
            var person = new Person { Name = name };
            if (career.Length == 0) return person;

            var startDates = career.Select(duty => DateTime.Parse(duty.Start)).ToList();
            for (var i = 0; i < career.Length; i++)
            {
                var isCurrent = i == career.Length - 1;
                person.AstronautDuties.Add(new AstronautDuty
                {
                    Rank = career[i].Rank,
                    DutyTitle = career[i].Title,
                    DutyStartDate = startDates[i],
                    DutyEndDate = isCurrent ? null : startDates[i + 1].AddDays(-1)
                });
            }

            var current = career[^1];
            person.AstronautDetail = new AstronautDetail
            {
                CurrentRank = current.Rank,
                CurrentDutyTitle = current.Title,
                CareerStartDate = startDates[0],
                CareerEndDate = current.Title == "RETIRED" ? startDates[^1].AddDays(-1) : null
            };
            return person;
        }
    }
}
