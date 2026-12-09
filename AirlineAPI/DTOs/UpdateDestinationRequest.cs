using System.ComponentModel.DataAnnotations;

namespace AirlineAPI.DTOs;

public class UpdateDestinationRequest
{
    [Required(ErrorMessage ="Şehir adı girilmeli.")]
    [RegularExpression(@"^[A-ZÇĞİÖŞÜ][a-zçğıöşü]*(\s[A-ZÇĞİÖŞÜ][a-zçğıöşü]*)*$",ErrorMessage ="Şehir adı büyük harfle başlamalı, devamı küçük harf olmalı (örn. Ankara).")]
    public string City{get;set;}="";
    [Required(ErrorMessage ="Uçuş no aralığı başlangıcı girilmeli.")]
    public int RangeStart{get;set;}
    [Required(ErrorMessage ="Uçuş no aralığı bitişi girilmeli.")]
    public int RangeEnd{get;set;}
    [Required(ErrorMessage ="Mesafe girilmeli.")]
    [Range(1,20000,ErrorMessage ="Mesafe 1 ile 20000 km arasında olmalı.")]
    public int DistanceKm{get;set;}
}