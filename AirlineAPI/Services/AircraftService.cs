using AirlineAPI.Data;
using AirlineAPI.Models;
using Microsoft.EntityFrameworkCore;

namespace AirlineAPI.Services;

public class AircraftService : IAircraftService
{
    private readonly AirlineDbContext _context;
    private readonly ILogger<AircraftService> _logger;
    public AircraftService(AirlineDbContext context, ILogger<AircraftService> logger)
    {
        _logger=logger;
        _context=context;
    }
    /// <summary>Checks manufacturer, model and the capacity range of that model. Throws a Turkish message on failure.</summary>
    private static void ValidateTypeAndCapacity(Aircraft aircraft)
    {
        if(!AircraftCatalog.ModelsByManufacturer.TryGetValue(aircraft.Manufacturer,out var models))
        {
            throw new InvalidOperationException($"Geçersiz üretici '{aircraft.Manufacturer}'. Sadece 'Airbus' ve 'Boeing' kabul edilir.");
        }
        var info=models.FirstOrDefault(m=>m.Name==aircraft.Model);
        if(info==null)
        {
            throw new InvalidOperationException($"'{aircraft.Model}' modeli '{aircraft.Manufacturer}' için geçersiz. {aircraft.Manufacturer} için geçerli modeller: {string.Join(", ",models.Select(m=>m.Name))}");
        }
        if(aircraft.Capacity<info.MinCapacity || aircraft.Capacity>info.MaxCapacity)
        {
            throw new InvalidOperationException($"{info.Name} için kapasite {info.MinCapacity} ile {info.MaxCapacity} arasında olmalı (girilen: {aircraft.Capacity}).");
        }
    }
    /// <summary>Next tail number suggestion: the last added TC-XXX plus one letter step (TC-JDM -> TC-JDN). First one is TC-JAA.</summary>
    public async Task<string> GetNextTailNumberAsync()
    {
        var taken=(await _context.Aircrafts.AsNoTracking().Select(a=>a.TailNumber).ToListAsync()).ToHashSet();
        var last=await _context.Aircrafts.AsNoTracking()
            .Where(a=>a.TailNumber.StartsWith("TC-"))
            .OrderByDescending(a=>a.Id)
            .Select(a=>a.TailNumber)
            .FirstOrDefaultAsync();
        string suffix=last!=null && last.Length==6 ? last.Substring(3) : "JAA";
        for(int i=0;i<26*26*26;i++)
        {
            suffix=NextSuffix(suffix);
            if(!taken.Contains("TC-"+suffix))
            {
                return "TC-"+suffix;
            }
        }
        throw new InvalidOperationException("Boş kuyruk numarası kalmadı.");
    }
    private static string NextSuffix(string suffix)
    {
        var chars=suffix.ToCharArray();
        for(int i=chars.Length-1;i>=0;i--)
        {
            if(chars[i]<'Z')
            {
                chars[i]++;
                return new string(chars);
            }
            chars[i]='A';
        }
        return new string(chars);
    }
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    public async Task<List<Aircraft>> GetAllAircraftsAsync()
    {
        return await _context.Aircrafts.ToListAsync();
    }
    public async Task<Aircraft?> GetAircraftByIdAsync(int id)
    {
        var aircraft= await _context.Aircrafts.FindAsync(id);
        if(aircraft==null)
        {
            _logger.LogWarning("Aircraft query failed. Aircraft ID {AircraftId} not found.", id);
        }
        return aircraft;
    }
    public async Task<bool> AddAircraftAsync(Aircraft aircraft)
    {
        ValidateTypeAndCapacity(aircraft);
        bool exists=await _context.Aircrafts.AnyAsync(a=>a.TailNumber==aircraft.TailNumber);
        if(exists)
        {
            _logger.LogWarning("Aircraft addition failed. Tail number {TailNumber} already exists.", aircraft.TailNumber);
            return false;
        }
        _context.Aircrafts.Add(aircraft);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Aircraft added successfully. ID: {AircraftId}, TailNumber: {TailNumber}, Model: {Model}", aircraft.Id, aircraft.TailNumber, aircraft.Model);
        return true;
    }
    public async Task<bool> UpdateAircraftAsync(int id, Aircraft updatedAircraft)
    {
        var existingAircraft=await _context.Aircrafts.FirstOrDefaultAsync(a=>a.Id==id);
        if(existingAircraft==null)
        {
            _logger.LogWarning("Aircraft update failed. Aircraft ID {AircraftId} not found.", id);
            return false;
        }
        ValidateTypeAndCapacity(updatedAircraft);
        if(await _context.Aircrafts.AnyAsync(a=>a.TailNumber==updatedAircraft.TailNumber && a.Id!=id))
        {
            throw new InvalidOperationException($"'{updatedAircraft.TailNumber}' kuyruk numarası başka bir uçağa ait.");
        }
        if(existingAircraft.Model!=updatedAircraft.Model || existingAircraft.Capacity!=updatedAircraft.Capacity)
        {
            // The seat layout is calculated from model and capacity: seats held on upcoming flights must still exist
            var newSeats=SeatLayoutBuilder.AllSeatNumbers(SeatLayoutBuilder.Build(updatedAircraft.Model,updatedAircraft.Capacity)).ToHashSet();
            var today=DateOnly.FromDateTime(DateTime.Now);
            var heldSeats=await _context.Tickets
                .Where(t=>t.Status!=TicketStatus.Cancelled && t.SeatNumber!=null && t.Flight.Date>=today && t.Flight.FlightSchedule.AircraftId==id)
                .Select(t=>t.SeatNumber)
                .Distinct()
                .ToListAsync();
            var lostSeats=heldSeats.Where(s=>s!=null && !newSeats.Contains(s)).ToList();
            if(lostSeats.Count>0)
            {
                _logger.LogWarning("Aircraft update failed. Aircraft ID {AircraftId} has upcoming tickets on seats that would not exist anymore: {Seats}", id, string.Join(", ",lostSeats));
                throw new InvalidOperationException($"Bu değişiklik, yaklaşan uçuşlarda satılmış koltukları ortadan kaldırır ({string.Join(", ",lostSeats)}). Önce o biletleri iptal et veya taşı.");
            }
        }
        existingAircraft.Manufacturer=updatedAircraft.Manufacturer;
        existingAircraft.Model=updatedAircraft.Model;
        existingAircraft.Capacity=updatedAircraft.Capacity;
        existingAircraft.TailNumber=updatedAircraft.TailNumber;

        await _context.SaveChangesAsync();

        _logger.LogInformation("Aircarft ID {AircraftId} updated successfully. TailNumber: {TailNumber}", id, existingAircraft.TailNumber);
        return true;
    }
    public async Task<bool> DeleteAircraftAsync(int id)
    {
        var aircraft=await _context.Aircrafts.FindAsync(id);
        if(aircraft==null)
        {
            _logger.LogWarning("Aircraft deletion failed. Aircaft ID {AircarftId} not found.", id);
            return false;
        }
        bool isInUse=await _context.FlightSchedules.AnyAsync(fs=>fs.AircraftId==id);
        if(isInUse)
        {
            _logger.LogWarning("Aircraft deletion failed. Aircraft ID {AircraftId} is assigned to a flight schedule.", id);
            throw new InvalidOperationException("Bu uçak en az bir uçuş tarifesine atanmış, silinemez.");
        }
        _context.Aircrafts.Remove(aircraft);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Aircraft ID {AircraftId} (TailNumber: {TailNumber}) deleted.", id, aircraft.TailNumber);
        return true;
    }
}