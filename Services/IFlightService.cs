using AirlineAPI.DTOs;
using AirlineAPI.Models;

namespace AirlineAPI.Services;

/// <summary>
/// Defines the contract for flight operations.
/// Any class implementing this interface must provide these methods.
/// </summary>
public interface IFlightService
{
    Task<List<Flight>> GetAllFlightsAsync();
    Task<Flight?> GetFlightByIdAsync(int id);
    Task<bool> AddFlightAsync(Flight flight);
    Task<bool> UpdateFlightAsync(int id,DateOnly newDate);
    Task<bool> DeleteFlightAsync(int id);
    Task<BulkFlightsResult> BulkCreateAsync(BulkFlightsRequest request);
    Task<SeatMapResponse?> GetSeatMapAsync(int flightId);
    Task<Dictionary<int,int>> GetAvailableSeatsAsync(IEnumerable<Flight> flights);
}

public record BulkFlightsResult(int Created,int SkippedExisting,int SkippedPast);
