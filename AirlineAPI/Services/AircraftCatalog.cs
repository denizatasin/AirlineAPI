namespace AirlineAPI.Services;

/// <summary>One aircraft model with the passenger capacity range it can realistically have.</summary>
public record AircraftModelInfo(string Name,int MinCapacity,int MaxCapacity,bool WideBody);

/// <summary>
/// The only manufacturers/models the airline uses, with a capacity range for each model.
/// Single source of truth: used for validation and sent to the frontend (api/Aircrafts/catalog).
/// Ranges are approximate real-world seating figures (multi-class layouts up to the maximum certified/typical).
/// </summary>
public static class AircraftCatalog
{
    public static readonly Dictionary<string,AircraftModelInfo[]> ModelsByManufacturer=new()
    {
        {"Boeing",new[]
        {
            new AircraftModelInfo("B737-800",126,189,false),
            new AircraftModelInfo("B737 MAX 8",138,189,false),
            new AircraftModelInfo("B737 MAX 9",150,220,false),
            new AircraftModelInfo("B737-900ER",160,220,false),
            new AircraftModelInfo("B777-300ER",300,550,true),
            new AircraftModelInfo("B787-9 Dreamliner",240,350,true),
        }},
        {"Airbus",new[]
        {
            new AircraftModelInfo("A320-200",130,186,false),
            new AircraftModelInfo("A320neo",130,195,false),
            new AircraftModelInfo("A321-200",170,220,false),
            new AircraftModelInfo("A321neo",180,240,false),
            new AircraftModelInfo("A330-200",220,380,true),
            new AircraftModelInfo("A330-300",250,440,true),
            new AircraftModelInfo("A350-900",280,440,true),
        }}
    };
    public static IEnumerable<string> Manufacturers=>ModelsByManufacturer.Keys;
    public static AircraftModelInfo? Find(string manufacturer,string model)
    {
        return ModelsByManufacturer.TryGetValue(manufacturer,out var models) ? models.FirstOrDefault(m=>m.Name==model) : null;
    }
}
