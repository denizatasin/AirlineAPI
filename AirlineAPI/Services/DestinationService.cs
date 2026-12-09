using AirlineAPI.Models;
using AirlineAPI.Data;
using Microsoft.EntityFrameworkCore;

namespace AirlineAPI.Services;

public class DestinationService:IDestinationService
{
    private readonly AirlineDbContext _context;
    private readonly ILogger<DestinationService> _logger;
    public DestinationService(AirlineDbContext context, ILogger<DestinationService> logger)
    {
        _logger=logger;
        _context=context;
    }
    private static bool IsValidRange(int rangeStart,int rangeEnd, out string? errorMessage)
    {
        errorMessage=null;
        if(rangeStart>=rangeEnd)
        {
            errorMessage=$"Aralık başlangıcı ({rangeStart}) bitişten ({rangeEnd}) küçük olmalı.";
            return false;
        }
        int numbers=rangeStart-rangeEnd+1;
        if(numbers%2!=0)
        {
            errorMessage=$"{rangeStart}-{rangeEnd} aralığı çift sayıda uçuş içermeli ki her gidiş uçuşunun bir dönüşü olsun.";
            return false;
        }        
        return true;
    }
    /// <summary>Flight-number ranges must not overlap: a number belongs to exactly one city.</summary>
    private async Task EnsureRangeIsFreeAsync(int rangeStart,int rangeEnd,int? excludeId)
    {
        var clash=await _context.Destinations.AsNoTracking()
            .FirstOrDefaultAsync(d=>d.Id!=excludeId && d.RangeStart<=rangeEnd && d.RangeEnd>=rangeStart);
        if(clash!=null)
        {
            throw new InvalidOperationException($"{rangeStart}-{rangeEnd} aralığı {clash.City} şehrinin aralığıyla ({clash.RangeStart}-{clash.RangeEnd}) çakışıyor. Başka bir aralık seç.");
        }
    }
    /// <summary>Suggests a free block of 6 flight numbers after the highest used number (start rounded up to a multiple of 10).</summary>
    public async Task<(int RangeStart,int RangeEnd)> GetNextFreeRangeAsync()
    {
        int maxEnd=await _context.Destinations.AnyAsync() ? await _context.Destinations.MaxAsync(d=>d.RangeEnd) : 0;
        int start=((maxEnd+1+9)/10)*10;
        return (start,start+5);
    }
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    public async Task<List<Destination>>GetAllDestinationsAsync()
    {
        return await _context.Destinations.ToListAsync();
    }
    public async Task<Destination?> GetDestinationByIdAsync(int id)
    {
        var destination = await _context.Destinations.FindAsync(id);
        if(destination==null)
        {
            _logger.LogWarning("Destination query failed. Destination ID {DestinationId} not found.", id);
        }
        return destination;
    }
    public async Task<bool> AddDestinationAsync(Destination destination)
    {
        if(!IsValidRange(destination.RangeStart,destination.RangeEnd,out string? rangeError))
        {
            _logger.LogWarning("Destination creation failed. Range validation error: {Error}", rangeError);
            throw new InvalidOperationException(rangeError);
        }
        await EnsureRangeIsFreeAsync(destination.RangeStart,destination.RangeEnd,null);
        if(await _context.Destinations.AnyAsync(d=>d.City==destination.City))
        {
            throw new InvalidOperationException($"{destination.City} zaten eklenmiş.");
        }
        _context.Destinations.Add(destination);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Destination added successfully. ID: {DestinationId}, City: {City}, Range: {RangeStart}-{RangeEnd}", destination.Id, destination.City, destination.RangeStart, destination.RangeEnd);
        return true;
    }
    public async Task<bool> UpdateDestinationAsync(int id,Destination updatedDestination)
    {
        var existingDestination=await _context.Destinations.FirstOrDefaultAsync(d=>d.Id==id);
        if(existingDestination==null)
        {
            _logger.LogWarning("Destination update failed. Destination ID {DestinationId} not found.", id);
            return false;
        }
        if(!IsValidRange(updatedDestination.RangeStart,updatedDestination.RangeEnd,out string? rangeError))
        {
            _logger.LogWarning("Destination update failed. Range validation error: {Error}", rangeError);
            throw new InvalidOperationException(rangeError);
        }
        await EnsureRangeIsFreeAsync(updatedDestination.RangeStart,updatedDestination.RangeEnd,id);
        if(await _context.Destinations.AnyAsync(d=>d.City==updatedDestination.City && d.Id!=id))
        {
            throw new InvalidOperationException($"{updatedDestination.City} zaten eklenmiş.");
        }
        existingDestination.City=updatedDestination.City;
        existingDestination.RangeStart=updatedDestination.RangeStart;
        existingDestination.RangeEnd=updatedDestination.RangeEnd;
        existingDestination.DistanceKm=updatedDestination.DistanceKm;
        
        await _context.SaveChangesAsync();
        
        _logger.LogInformation("Destination ID {DestinationId} updated successfully. City: {City}", id, existingDestination.City);
        return true;
    }
    public async Task<bool> DeleteDestinationAsync(int id)
    {
        var destination=await _context.Destinations.FindAsync(id);
        if(destination==null)
        {
            _logger.LogWarning("Destination deletion failed. Destination ID {DestionationId} not found.", id);
            return false;
        }
        bool isInUse=await _context.FlightSchedules.AnyAsync(fs=>fs.DestinationId==id);
        if(isInUse)
        {
            _logger.LogWarning("Destination deletion failed. Destination ID {DestinationId} is in use by flight schedules.", id);
            throw new InvalidOperationException("Bu şehir bir veya daha fazla uçuş tarifesine atanmış, silinemez.");
        }
        _context.Destinations.Remove(destination);
        await _context.SaveChangesAsync();

        _logger.LogInformation("Destination ID {DestinationId} ({City}) deleted.", id, destination.City);
        return true;
    }
}