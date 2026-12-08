using System.ComponentModel.DataAnnotations;
namespace AirlineAPI.DTOs;

public class BulkFlightsRequest
{
    [Required(ErrorMessage ="En az bir uçuş hattı seçilmeli.")]
    [MinLength(1,ErrorMessage ="En az bir uçuş hattı seçilmeli.")]
    public List<int> FlightScheduleIds{get;set;}=new();
    public DateOnly StartDate{get;set;}
    public DateOnly EndDate{get;set;}
    /// <summary>0=Pazar ... 6=Cumartesi (System.DayOfWeek). Boşsa her gün.</summary>
    public List<int> DaysOfWeek{get;set;}=new();
}
