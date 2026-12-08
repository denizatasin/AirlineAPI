using AirlineAPI.DTOs;
using AirlineAPI.Models;
using AirlineAPI.Data;
using Microsoft.EntityFrameworkCore;

namespace AirlineAPI.Services;

/// <summary>
/// Implements flight-related business operations.
/// Communicates with the database through Entity Framework Core
/// using AirlineDbContext.
/// </summary>
public class FlightService : IFlightService
{
    private readonly AirlineDbContext _context;
    private readonly ILogger<FlightService> _logger;
    public FlightService(AirlineDbContext context, ILogger<FlightService> logger)
    {
        _context=context;
        _logger=logger;
    }
    private static bool IsValidFlightDate(DateOnly date)
    {
        return date>=DateOnly.FromDateTime(DateTime.Now);
    }
    private async Task<(bool isValid,string? errorMessage)>ValidateFlightScheduleExistsAsync(int flightScheduleId)
    {
        var scheduleExists=await _context.FlightSchedules.AnyAsync(fs=>fs.Id==flightScheduleId);
        if(scheduleExists)
        {
            return(true,null);
        }
        var availableSchedules=await _context.FlightSchedules.Include(fs=>fs.Aircraft).OrderBy(s => s.Id).ToListAsync();
        if(!availableSchedules.Any())
        {
            return(false,$"{flightScheduleId} numaralı uçuş tarifesi bulunamadı. Sistemde henüz tarife yok.");
        }
        var table = string.Join("\n", availableSchedules.Select(s => $"Id: {s.Id} | Route: {s.Departure} -> {s.Arrival} | Time: {s.DepartureTime:hh\\:mm} - {s.ArrivalTime:hh\\:mm} | Aircraft: {s.Aircraft?.Model ?? "N/A"} (AircraftId: {s.AircraftId})"));
        var errorMessage = $"FlightSchedule with Id '{flightScheduleId}' not found.\n\nAvailable Flight Schedules:\n{table}";
        return (false,errorMessage);    
    }
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    public async Task<List<Flight>> GetAllFlightsAsync()
    {
        return await _context.Flights.Include(f=>f.FlightSchedule).ThenInclude(fs=>fs.Aircraft).ToListAsync();
    }
    public async Task<Flight?> GetFlightByIdAsync(int id)
    {
        var flight= await _context.Flights.Include(f=>f.FlightSchedule).ThenInclude(fs=>fs.Aircraft).FirstOrDefaultAsync(f=>f.Id==id);
        if(flight==null)
        {
            _logger.LogWarning("Flight query failed. Flight ID {FlightId} not found.", id);
        }
        return flight;
    }
    public async Task<bool> AddFlightAsync(Flight flight)
    {
        bool exists=await _context.Flights.AnyAsync(f=>f.FlightScheduleId==flight.FlightScheduleId && f.Date==flight.Date);
        if(exists)
        {
            _logger.LogWarning("Flight creation failed. Flight already exists for Schedule ID {FlightScheduleId} on Date {Date}", flight.FlightScheduleId, flight.Date);
            return false;
        }
        var scheduleValidation=await ValidateFlightScheduleExistsAsync(flight.FlightScheduleId);
        if(!scheduleValidation.isValid)
        {
            _logger.LogWarning("Flight creation failed. Schedule validation error {Reason}",scheduleValidation.errorMessage);
            throw new InvalidOperationException(scheduleValidation.errorMessage);
        }
        if(!IsValidFlightDate(flight.Date))
        {
            _logger.LogWarning("Flight creation failed. Cannot create a flight with past date: {Date}",flight.Date);
            throw new InvalidOperationException($"Geçmiş tarihli uçuş oluşturulamaz ({flight.Date}). Tarih bugün veya sonrası olmalı.");
        }
        _context.Flights.Add(flight);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Flight created successfully. ID: {FlightId}, ScheduleID: {ScheduleId}, Date: {Date}", flight.Id, flight.FlightScheduleId, flight.Date);
        return true;
    }
    public async Task<bool> UpdateFlightAsync(int id,DateOnly newDate)
    {
        var existingFlight=await _context.Flights.FirstOrDefaultAsync(f=>f.Id==id);
        if(existingFlight==null)
        {
            _logger.LogWarning("Flight update failed. Flight ID {FlightId} not found.",id);
            return false;
        }
        var scheduleValidation=await ValidateFlightScheduleExistsAsync(existingFlight.FlightScheduleId);
        if(!scheduleValidation.isValid)
        {
            _logger.LogWarning("Flight update failed. Schedule validation error: {Reason}",scheduleValidation.errorMessage);
            throw new InvalidOperationException(scheduleValidation.errorMessage);
        }
        if(!IsValidFlightDate(newDate))
        {
            _logger.LogWarning("Flight update failed. Invalid past date: {Date}",newDate);
            throw new InvalidOperationException($"Uçuş geçmiş bir tarihe güncellenemez ({newDate}). Tarih bugün veya sonrası olmalı.");
        }
        var oldDate=existingFlight.Date;
        existingFlight.Date=newDate;
        await _context.SaveChangesAsync();

        _logger.LogInformation("Flight ID {FlightId} date changed from {OldDate} to {NewDate}", id, oldDate, newDate);
        return true;
    }
    // Free seats per flight: aircraft capacity minus active (not cancelled) tickets. Flights need their Aircraft loaded.
    public async Task<Dictionary<int,int>> GetAvailableSeatsAsync(IEnumerable<Flight> flights)
    {
        var activeCounts=await _context.Tickets.Where(t=>t.Status!=TicketStatus.Cancelled)
            .GroupBy(t=>t.FlightId).Select(g=>new{FlightId=g.Key,Count=g.Count()})
            .ToDictionaryAsync(x=>x.FlightId,x=>x.Count);
        return flights.ToDictionary(f=>f.Id,f=>Math.Max(0,f.FlightSchedule.Aircraft.Capacity-(activeCounts.TryGetValue(f.Id,out var used) ? used : 0)));
    }
    public async Task<SeatMapResponse?> GetSeatMapAsync(int flightId)
    {
        var flight=await _context.Flights.Include(f=>f.FlightSchedule).ThenInclude(fs=>fs.Aircraft).Include(f=>f.FlightSchedule).ThenInclude(fs=>fs.Destination).FirstOrDefaultAsync(f=>f.Id==flightId);
        if(flight==null)
        {
            return null;
        }
        var aircraft=flight.FlightSchedule.Aircraft;
        var activeTickets=await _context.Tickets.Where(t=>t.FlightId==flightId && t.Status!=TicketStatus.Cancelled).Select(t=>t.SeatNumber).ToListAsync();
        var response=new SeatMapResponse
        {
            FlightId=flight.Id,
            FlightNumber=flight.FlightSchedule.FlightNumber,
            Model=aircraft.Model,
            Capacity=aircraft.Capacity,
            BasePrice=flight.FlightSchedule.Price,
            AvailableSeats=Math.Max(0,aircraft.Capacity-activeTickets.Count),
            TakenSeats=activeTickets.Where(s=>s!=null).Select(s=>s!).ToList()
        };
        foreach(var cabin in SeatLayoutBuilder.Build(aircraft.Model,aircraft.Capacity))
        {
            response.Cabins.Add(new SeatCabinResponse
            {
                Name=cabin.Name,
                Layout=cabin.Layout,
                Price=SeatLayoutBuilder.PriceFor(flight.FlightSchedule.Price,cabin.Name),
                Miles=MilesRules.Earned(flight.FlightSchedule.Destination.DistanceKm,cabin.Name),
                Rows=SeatLayoutBuilder.RowsOf(cabin).Select(r=>new SeatRowResponse{Number=r.Number,Seats=r.Seats}).ToList()
            });
        }
        return response;
    }
    public async Task<bool> DeleteFlightAsync(int id)
    {
        var flight=await _context.Flights.FindAsync(id);
        if(flight==null)
        {
            _logger.LogWarning("Flight deletion failed. Flight ID {FlightId} not found.", id);
            return false;
        }
        int ticketCount=await _context.Tickets.CountAsync(t=>t.FlightId==id);
        if(ticketCount>0)
        {
            _logger.LogWarning("Flight deletion failed. Flight ID {FlightId} has {TicketCount} ticket(s).",id,ticketCount);
            throw new InvalidOperationException($"{id} numaralı uçuş silinemez: bu uçuşa ait {ticketCount} bilet var.");
        }
        _context.Flights.Remove(flight);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Flight ID {FlightId} deleted", id);
        return true;
    }
    public async Task<BulkFlightsResult> BulkCreateAsync(BulkFlightsRequest request)
    {
        var ids=request.FlightScheduleIds.Distinct().ToList();
        if(ids.Count==0)
        {
            throw new InvalidOperationException("En az bir uçuş hattı seçilmeli.");
        }
        if(request.EndDate<request.StartDate)
        {
            throw new InvalidOperationException("Bitiş tarihi başlangıç tarihinden önce olamaz.");
        }
        int totalDays=request.EndDate.DayNumber-request.StartDate.DayNumber+1;
        if(totalDays>366)
        {
            throw new InvalidOperationException($"Tarih aralığı en fazla 366 gün olabilir (seçilen: {totalDays} gün).");
        }
        if(request.DaysOfWeek.Any(d=>d<0||d>6))
        {
            throw new InvalidOperationException("Geçersiz gün seçimi.");
        }
        var weekdays=request.DaysOfWeek.Count==0
            ? Enum.GetValues<DayOfWeek>().ToHashSet()
            : request.DaysOfWeek.Select(d=>(DayOfWeek)d).ToHashSet();

        var schedules=await _context.FlightSchedules.AsNoTracking().Where(s=>ids.Contains(s.Id)).ToListAsync();
        var missing=ids.Except(schedules.Select(s=>s.Id)).ToList();
        if(missing.Count>0)
        {
            throw new InvalidOperationException($"Uçuş hattı bulunamadı (Id: {string.Join(", ",missing)}).");
        }
        var existing=await _context.Flights
            .Where(f=>ids.Contains(f.FlightScheduleId) && f.Date>=request.StartDate && f.Date<=request.EndDate)
            .Select(f=>new{f.FlightScheduleId,f.Date})
            .ToListAsync();
        var existingKeys=existing.Select(f=>(f.FlightScheduleId,f.Date)).ToHashSet();

        var now=DateTime.Now;
        int skippedExisting=0,skippedPast=0;
        var newFlights=new List<Flight>();
        for(int i=0;i<totalDays;i++)
        {
            var date=request.StartDate.AddDays(i);
            if(!weekdays.Contains(date.DayOfWeek))
            {
                continue;
            }
            foreach(var schedule in schedules)
            {
                if(existingKeys.Contains((schedule.Id,date)))
                {
                    skippedExisting++;
                    continue;
                }
                var departure=date.ToDateTime(TimeOnly.FromTimeSpan(schedule.DepartureTime));
                if(departure<now)
                {
                    skippedPast++;
                    continue;
                }
                newFlights.Add(new Flight{FlightScheduleId=schedule.Id,Date=date});
            }
        }
        if(newFlights.Count>0)
        {
            _context.Flights.AddRange(newFlights);
            await _context.SaveChangesAsync();
        }
        _logger.LogInformation("Bulk flights created. Created: {Created}, SkippedExisting: {Existing}, SkippedPast: {Past}",newFlights.Count,skippedExisting,skippedPast);
        return new BulkFlightsResult(newFlights.Count,skippedExisting,skippedPast);
    }
}
